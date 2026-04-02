/**
 * Episodic Memory Task
 * Logic for Encoding and Testing (Where -> What -> When)
 */

document.addEventListener('DOMContentLoaded', () => {
    const app = {
        state: {
            phase: 'start', // start, encoding, testing, result
            currentSubPhase: 0,
            trials: [],
            currentQuestionIndex: 0,
            responses: [],
            score: 0,
            totalQuestions: 0,
            selectedOption: 1,
            opt2WhatSelected: [],
            opt2MatchStep: 0
        },

        config: {
            environments: [
                { id: 't1', name: '전갈 장소', bg: 'assets/training/1_scorpion_training.png', objId: 'scorpion' },
                { id: 't2', name: '나뭇가지 장소', bg: 'assets/training/2_branch_training.png', objId: 'branch' },
                { id: 't3', name: '나침반 장소', bg: 'assets/training/3_compass_training.png', objId: 'compass' },
                { id: 't4', name: '뱀 장소', bg: 'assets/training/4_snake_training.png', objId: 'snake' },
                { id: 't5', name: '우물 장소', bg: 'assets/training/5_well_training.png', objId: 'well' },
                { id: 't6', name: '선인장 장소', bg: 'assets/training/6_cactus_training.png', objId: 'cactus' },
                { id: 't7', name: '항아리 장소', bg: 'assets/training/7_vase_training.png', objId: 'vase' }
            ],
            backgroundOptions: [
                { id: 'bg1', img: 'assets/backgrounds/1_bg.png' },
                { id: 'bg2', img: 'assets/backgrounds/2_bg.png' },
                { id: 'bg3', img: 'assets/backgrounds/3_bg.png' },
                { id: 'bg4', img: 'assets/backgrounds/4_bg.png' }
            ],
            objects: [
                { id: 'scorpion', name: '전갈', img: 'assets/objects/remove_bg/scorpion.png' },
                { id: 'branch', name: '나뭇가지', img: 'assets/objects/remove_bg/branch.png' },
                { id: 'compass', name: '나침반', img: 'assets/objects/remove_bg/compass.png' },
                { id: 'snake', name: '뱀', img: 'assets/objects/remove_bg/snake.png' },
                { id: 'well', name: '우물', img: 'assets/objects/remove_bg/well.png' },
                { id: 'cactus', name: '선인장', img: 'assets/objects/remove_bg/cactus.png' },
                { id: 'vase', name: '항아리', img: 'assets/objects/remove_bg/vase.png' }
            ],
            questionFlow: ['where', 'what', 'when']
        },

        init() {
            this.screenContainer = document.getElementById('screen-container');
            this.nextBtn = document.getElementById('next-btn');
            this.progressBar = document.getElementById('progress-bar');
            this.taskTitle = document.getElementById('task-title');

            this.nextBtn.addEventListener('click', () => this.handleNext());
            this.renderStartScreen();
        },

        renderStartScreen() {
            this.state.phase = 'start';
            this.screenContainer.innerHTML = `
                <div class="start-screen fade-in">
                    <h1 class="start-title">에피소드 기억 훈련</h1>
                    <p class="instruction-text">방문하는 장소와 그곳에 있는 물건들을 잘 기억해 보세요.</p>
                    <button id="start-btn" class="primary-btn">시작하기</button>
                </div>
            `;
            document.getElementById('start-btn').addEventListener('click', () => {
                this.setupTask();
                this.startEncoding();
            });
        },

        setupTask() {
            // Task is now fixed based on the user-provided order (1-7)
            this.state.trials = this.config.environments.map((env, index) => ({
                env: env,
                obj: this.config.objects.find(o => o.id === env.objId),
                visitOrder: index + 1
            }));
            
            this.state.totalQuestions = this.config.questionFlow.length;
            this.state.score = 0;
            this.state.currentQuestionIndex = 0;
            this.state.q1Attempts = 0; 
            this.state.q2Attempts = 0; 
            this.state.whenStep = 0;
            this.state.whenAttempts = 0; // Track attempts for Question 3
            this.state.correctWhenIds = [];
        },

        updateProgress(percent) {
            this.progressBar.style.width = `${percent}%`;
        },

        // --- CUSTOM MODAL SYSTEM ---
        showCustomModal(config) {
            const overlay = document.createElement('div');
            overlay.className = 'modal-overlay fade-in';
            overlay.innerHTML = `
                <div class="modal-content" style="${config.img ? 'max-width: 800px;' : 'max-width: 500px;'}">
                    <h2 class="modal-title">${config.title}</h2>
                    ${config.img ? `<img src="${config.img}" class="modal-img" style="${config.img.includes('training') ? 'height: 400px;' : ''}">` : ''}
                    <button class="modal-btn">${config.btnText}</button>
                </div>
            `;
            document.body.appendChild(overlay);

            overlay.querySelector('.modal-btn').addEventListener('click', () => {
                overlay.remove();
                if (config.callback) config.callback();
            });
        },

        // --- ENCODING PHASE ---
        startEncoding() {
            this.state.phase = 'encoding';
            this.state.currentSubPhase = 0;
            this.showEncodingStep();
        },

        showEncodingStep() {
            const trial = this.state.trials[this.state.currentSubPhase];
            if (!trial) {
                this.renderOptionSelect();
                return;
            }

            this.updateProgress((this.state.currentSubPhase / this.state.trials.length) * 50);
            this.taskTitle.innerText = `${trial.visitOrder}번째 장소 방문 중...`;

            this.screenContainer.innerHTML = `
                <div class="encoding-screen fade-in">
                    <div class="place-display" style="
                        width: 900px; height: 500px; 
                        background-image: url('${trial.env.bg}');
                        background-size: cover;
                        background-position: center;
                        border-radius: 20px;
                        box-shadow: 0 10px 30px rgba(0,0,0,0.5);
                    ">
                    </div>
                    <p class="instruction-text" style="font-size: 1.5rem; margin-top: 30px;">
                        ${trial.visitOrder}번째 장소: <b>${trial.env.name}</b>
                    </p>
                </div>
            `;

            this.nextBtn.classList.remove('hidden');
            this.nextBtn.innerText = "다음 장소로";
            if (this.state.currentSubPhase === this.state.trials.length - 1) {
                this.nextBtn.innerText = "방문 완료";
            }
        },

        renderOptionSelect() {
            this.state.phase = 'option-selection';
            this.updateProgress(50);
            this.taskTitle.innerText = "훈련 설정";
            this.nextBtn.classList.add('hidden');

            this.screenContainer.innerHTML = `
                <div class="option-select-screen fade-in">
                    <h2 class="question-text">질문 순서를 선택해 주세요</h2>
                    <div class="options-grid">
                        <div class="option-card" id="opt-1">
                            <h3>옵션 1</h3>
                            <p>장소 ➜ 사물 ➜ 시간</p>
                        </div>
                        <div class="option-card" id="opt-2">
                            <h3>옵션 2</h3>
                            <p>사물 ➜ 장소 ➜ 시간</p>
                        </div>
                    </div>
                </div>
            `;

            document.getElementById('opt-1').addEventListener('click', () => {
                this.state.selectedOption = 1;
                this.config.questionFlow = ['where', 'what', 'when'];
                this.startTesting();
            });

            document.getElementById('opt-2').addEventListener('click', () => {
                this.state.selectedOption = 2;
                this.config.questionFlow = ['what', 'where', 'when'];
                this.startTesting();
            });
        },

        getEnvPosition(id) {
            // Simplified since we now have separate background files
            return 'center';
        },

        // --- TESTING PHASE ---
        startTesting() {
            this.state.phase = 'testing';
            this.state.currentQuestionIndex = 0;
            this.showQuestion();
        },

        showQuestion() {
            const questionType = this.config.questionFlow[this.state.currentQuestionIndex];
            this.updateProgress(50 + (this.state.currentQuestionIndex / this.state.totalQuestions) * 50);
            
            if (this.state.selectedOption === 2) {
                if (questionType === 'what') this.renderOpt2What();
                else if (questionType === 'where') this.renderOpt2Where();
                else if (questionType === 'when') this.renderWhenQuestion();
                return;
            }

            if (questionType === 'where') this.renderWhereQuestion();
            else if (questionType === 'what') this.renderWhatQuestion();
            else if (questionType === 'when') this.renderWhenQuestion();
            else this.showResults();
        },

        // --- OPTION 2 SPECIFIC QUESTIONS ---
        renderOpt2What() {
            this.taskTitle.innerText = "질문 1: 사물 기억 (다중 선택)";
            this.state.opt2WhatSelected = [];

            this.screenContainer.innerHTML = `
                <div class="question-screen fade-in">
                    <h2 class="question-text">오늘 발견한 물건(물체)를 모두 고르세요</h2>
                    <div class="objects-container" style="margin-top: 20px;">
                        ${this.config.objects.map(obj => `
                            <div class="object-item" data-id="${obj.id}">
                                <img src="${obj.img}" alt="${obj.name}">
                            </div>
                        `).join('')}
                    </div>
                </div>
            `;

            this.nextBtn.classList.add('hidden');
            this.screenContainer.querySelectorAll('.object-item').forEach(item => {
                item.addEventListener('click', (e) => {
                    const id = e.currentTarget.dataset.id;
                    if (this.state.opt2WhatSelected.includes(id)) {
                        this.state.opt2WhatSelected = this.state.opt2WhatSelected.filter(i => i !== id);
                        e.currentTarget.classList.remove('selected');
                    } else {
                        if (this.state.opt2WhatSelected.length < 7) {
                            this.state.opt2WhatSelected.push(id);
                            e.currentTarget.classList.add('selected');
                        }
                    }

                    if (this.state.opt2WhatSelected.length === 7) {
                        this.state.score++;
                        this.showCustomModal({
                            title: "모든 물건을 찾으셨어요!",
                            btnText: "다음 질문으로",
                            callback: () => {
                                this.state.currentQuestionIndex++;
                                this.showQuestion();
                            }
                        });
                    }
                });
            });
        },

        renderOpt2Where() {
            const step = this.state.opt2MatchStep;
            const trial = this.state.trials[step];
            
            this.taskTitle.innerText = `질문 2: 장소-사물 매칭 (${step + 1}/7)`;
            
            this.screenContainer.innerHTML = `
                <div class="question-screen fade-in">
                    <h2 class="question-text">해당 장소에 있었던 물체는 무엇인가요?</h2>
                    <div class="place-card" style="
                        width: 500px; height: 300px; margin-bottom: 30px;
                        background-image: url('${this.config.backgroundOptions[Math.min(step, 2)].img}'); /* Fallback to bg options or use trial bg */
                        background-image: url('${this.config.environments[step].bg}');
                        cursor: default;
                    "></div>
                    <div class="objects-container">
                        ${this.config.objects.map(obj => `
                            <div class="object-item" data-id="${obj.id}">
                                <img src="${obj.img}" alt="${obj.name}">
                            </div>
                        `).join('')}
                    </div>
                </div>
            `;

            this.nextBtn.classList.add('hidden');
            this.screenContainer.querySelectorAll('.object-item').forEach(item => {
                item.addEventListener('click', (e) => {
                    const isCorrect = e.currentTarget.dataset.id === trial.obj.id;
                    
                    if (isCorrect) {
                        this.state.score++;
                        this.showCustomModal({
                            title: "잘 하셨어요!",
                            btnText: step < 6 ? "다음 장소로" : "다음 질문으로",
                            callback: () => {
                                if (step < 6) {
                                    this.state.opt2MatchStep++;
                                    this.renderOpt2Where();
                                } else {
                                    this.state.currentQuestionIndex++;
                                    this.showQuestion();
                                }
                            }
                        });
                    } else {
                        // For Option 2 Question 2, we reuse the retry logic
                        this.showCustomModal({
                            title: "다시 한번 해볼까요?",
                            btnText: "다시 시도",
                            callback: () => {}
                        });
                    }
                });
            });
        },

        renderWhereQuestion() {
            this.taskTitle.innerText = "질문 1: 장소 기억";
            const options = this.config.backgroundOptions;
            
            this.screenContainer.innerHTML = `
                <div class="question-screen fade-in">
                    <h2 class="question-text">이 중에서 오늘 가지 않은 곳은 어디일까요?</h2>
                    <div class="place-strip">
                        ${options.map(bg => `
                            <div class="place-card" data-id="${bg.id}" style="
                                background-image: url('${bg.img}');
                            "></div>
                        `).join('')}
                    </div>
                </div>
            `;

            this.nextBtn.classList.add('hidden');
            this.screenContainer.querySelectorAll('.place-card').forEach(card => {
                card.addEventListener('click', (e) => {
                    const selectedId = e.currentTarget.dataset.id;
                    const isCorrect = selectedId === 'bg4'; // Correct answer is always bg4
                    
                    if (isCorrect) {
                        this.state.score++;
                        this.showCustomModal({
                            title: "잘 하셨어요!",
                            btnText: "다음 질문으로",
                            callback: () => {
                                this.state.currentQuestionIndex++;
                                this.showQuestion();
                            }
                        });
                    } else {
                        this.state.q1Attempts++;
                        // Directly show modal without 'X' feedback as requested
                        if (this.state.q1Attempts < 5) {
                            // Retry popup
                            this.showCustomModal({
                                title: "다시 한번 해볼까요?",
                                btnText: "다시 시도",
                                callback: () => { /* Just close and allow retry */ }
                            });
                        } else {
                            // Final failure popup
                            this.showCustomModal({
                                title: "오늘은 다음 장소에 방문하지 않았어요",
                                img: "assets/backgrounds/4_bg.png",
                                btnText: "확인",
                                callback: () => {
                                    // Move to next question after failing 5 times
                                    this.state.currentQuestionIndex++;
                                    this.showQuestion();
                                }
                            });
                        }
                    }
                });
            });
        },

        renderWhatQuestion() {
            // Hardcoded to 1_bg as requested, target is scorpion (from visit 1)
            const targetObjId = 'scorpion';
            
            this.taskTitle.innerText = "질문 2: 사물 기억";
            this.screenContainer.innerHTML = `
                <div class="question-screen fade-in">
                    <h2 class="question-text">해당 장소에서 발견한 물건(물체)는 무엇인가요?</h2>
                    <div class="place-card" style="
                        width: 450px; height: 250px; margin-bottom: 30px;
                        background-image: url('assets/backgrounds/1_bg.png');
                        cursor: default;
                    "></div>
                    <div class="objects-container">
                        ${this.config.objects.map(obj => `
                            <div class="object-item" data-id="${obj.id}">
                                <img src="${obj.img}" alt="${obj.name}">
                            </div>
                        `).join('')}
                    </div>
                </div>
            `;

            this.nextBtn.classList.add('hidden');
            this.screenContainer.querySelectorAll('.object-item').forEach(item => {
                item.addEventListener('click', (e) => {
                    const isCorrect = e.currentTarget.dataset.id === targetObjId;
                    
                    if (isCorrect) {
                        // Success modal replaces the checkmark
                        this.state.score++;
                        this.showCustomModal({
                            title: "잘 하셨어요!",
                            btnText: "다음 질문으로",
                            callback: () => {
                                this.state.currentQuestionIndex++;
                                this.showQuestion();
                            }
                        });
                    } else {
                        this.state.q2Attempts++;
                        if (this.state.q2Attempts < 5) {
                            // Retry popup
                            this.showCustomModal({
                                title: "다시 한번 해볼까요?",
                                btnText: "다시 시도",
                                callback: () => { /* Ready for retry */ }
                            });
                        } else {
                            // Final failure popup with training image
                            this.showCustomModal({
                                title: "해당 장소에서 발견한 물건이에요",
                                img: "assets/training/1_scorpion_training.png",
                                btnText: "확인",
                                callback: () => {
                                    this.state.currentQuestionIndex++;
                                    this.showQuestion();
                                }
                            });
                        }
                    }
                });
            });
        },

        renderWhenQuestion() {
            const ordinals = ["첫 번째", "두 번째", "세 번째", "네 번째", "다섯 번째", "여섯 번째", "일곱 번째"];
            const currentOrdinal = ordinals[this.state.whenStep];
            
            this.taskTitle.innerText = `질문 3: 시간 기억 (${this.state.whenStep + 1}/7)`;
            
            // Filter out already correctly selected locations
            const availableTrials = this.state.trials.filter(t => !this.state.correctWhenIds.includes(t.env.id));
            const shuffledOptions = [...availableTrials].sort(() => Math.random() - 0.5);

            // Generate History HTML
            const historyHtml = this.state.correctWhenIds.map((id, index) => {
                const trial = this.state.trials.find(t => t.env.id === id);
                return `
                    <div class="history-item">
                        <div class="history-card" style="background-image: url('${trial.env.bg}');"></div>
                        <span class="history-label">${ordinals[index]}</span>
                    </div>
                `;
            }).join('');

            this.screenContainer.innerHTML = `
                <div class="question-screen fade-in">
                    ${this.state.correctWhenIds.length > 0 ? `
                        <div class="history-strip">
                            ${historyHtml}
                        </div>
                    ` : ''}
                    <h2 class="question-text">${currentOrdinal} 방문했던 장소는 어디인가요?</h2>
                    <p class="instruction-text">아래 장소 중 순서에 맞는 곳을 선택하세요.</p>
                    <div class="place-strip">
                        ${shuffledOptions.map(t => `
                            <div class="place-card" data-id="${t.env.id}" style="
                                background-image: url('${t.env.bg}');
                            "></div>
                        `).join('')}
                    </div>
                </div>
            `;

            this.nextBtn.classList.add('hidden');
            const cards = this.screenContainer.querySelectorAll('.place-card');
            cards.forEach(card => {
                card.addEventListener('click', (e) => {
                    const selectedId = e.currentTarget.dataset.id;
                    const correctId = this.state.trials[this.state.whenStep].env.id;

                    if (selectedId === correctId) {
                        this.state.score++; 
                        this.state.correctWhenIds.push(selectedId);
                        this.state.whenStep++;
                        this.state.whenAttempts = 0; // Reset for next step

                        this.showCustomModal({
                            title: "잘 하셨어요!",
                            btnText: "다음 순서 고르기",
                            callback: () => {
                                if (this.state.whenStep < 7) {
                                    this.renderWhenQuestion();
                                } else {
                                    this.showResults();
                                }
                            }
                        });
                    } else {
                        this.state.whenAttempts++;
                        // Directly show modal without 'X' feedback for consistency with Q1/Q2
                        if (this.state.whenAttempts < 5) {
                            this.showCustomModal({
                                title: "다시 한번 해볼까요?",
                                btnText: "다시 시도",
                                callback: () => { /* Ready for retry */ }
                            });
                        } else {
                            // 5 failed attempts - reveal answer
                            const correctCard = Array.from(cards).find(c => c.dataset.id === correctId);
                            if (correctCard) correctCard.classList.add('correct-highlight');

                            this.showCustomModal({
                                title: "이번 순서의 정답은 여기였어요",
                                img: this.state.trials[this.state.whenStep].env.bg,
                                btnText: "확인",
                                callback: () => {
                                    this.state.correctWhenIds.push(correctId);
                                    this.state.whenStep++;
                                    this.state.whenAttempts = 0; // Reset

                                    if (this.state.whenStep < 7) {
                                        this.renderWhenQuestion();
                                    } else {
                                        this.showResults();
                                    }
                                }
                            });
                        }
                    }
                });
            });
        },

        handleAnswer(isCorrect) {
            if (isCorrect) {
                this.state.score++;
                this.showFeedback(true);
            } else {
                this.showFeedback(false);
            }
        },

        showFeedback(isCorrect, callback) {
            const feedbackOverlay = document.createElement('div');
            feedbackOverlay.className = `feedback-overlay fade-in ${isCorrect ? 'correct' : 'incorrect'}`;
            feedbackOverlay.innerHTML = isCorrect ? '<span>✓</span>' : '<span>✗</span>';
            document.body.appendChild(feedbackOverlay);

            setTimeout(() => {
                feedbackOverlay.remove();
                if (callback) {
                    callback();
                } else {
                    this.state.currentQuestionIndex++;
                    if (this.state.currentQuestionIndex < this.state.totalQuestions) {
                        this.showQuestion();
                    } else {
                        this.showResults();
                    }
                }
            }, 1000);
        },

        showResults() {
            this.updateProgress(100);
            this.taskTitle.innerText = "훈련 완료";
            this.screenContainer.innerHTML = `
                <div class="start-screen fade-in">
                    <h1 class="start-title" style="font-size: 2.5rem; margin-bottom: 40px; color: white; -webkit-text-fill-color: white; background: none;">오늘 하루를 다 기억해냈다!</h1>
                    <div style="font-size: 1.2rem; color: var(--text-dim); margin-bottom: 50px;">
                        축하합니다! 모든 에피소드 기억 훈련 단계를 성공적으로 마쳤습니다.
                    </div>
                    <button id="end-btn" class="primary-btn">훈련 종료</button>
                </div>
            `;
            document.getElementById('end-btn').addEventListener('click', () => {
                alert("훈련이 종료되었습니다. 수고하셨습니다!");
                location.reload(); // Reset for next session or could be redirected
            });
        },

        handleNext() {
            if (this.state.phase === 'encoding') {
                this.state.currentSubPhase++;
                this.showEncodingStep();
            }
        }
    };

    // Add CSS for feedback overlay dynamically
    const style = document.createElement('style');
    style.textContent = `
        .feedback-overlay {
            position: fixed; top: 0; left: 0; width: 100%; height: 100%;
            display: flex; justify-content: center; align-items: center;
            z-index: 1000; font-size: 10rem; pointer-events: none;
        }
        .feedback-overlay.correct { color: var(--success-color); background: rgba(16, 185, 129, 0.1); }
        .feedback-overlay.incorrect { color: var(--error-color); background: rgba(239, 68, 68, 0.1); }
    `;
    document.head.appendChild(style);

    app.init();
});
