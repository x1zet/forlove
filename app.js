(() => {
  const cfg = window.SITE_CONFIG;
  if (!cfg) return;

  // ==========================================================================
  // 1. УТИЛИТЫ И СКЛОНЕНИЯ
  // ==========================================================================
  function pluralRu(n, forms) {
    const abs = Math.abs(n) % 100;
    const n1 = abs % 10;
    if (abs > 10 && abs < 20) return forms[2];
    if (n1 > 1 && n1 < 5) return forms[1];
    if (n1 === 1) return forms[0];
    return forms[2];
  }

  function pad2(num) {
    return String(num).padStart(2, "0");
  }

  function showScreen(screenId) {
    document.querySelectorAll(".screen").forEach((s) => s.classList.remove("screen--active"));
    const target = document.getElementById(screenId);
    if (target) {
      target.classList.add("screen--active");
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  }

  // ==========================================================================
  // 2. КОНФЕТТИ И СЕРДЕЧКИ (CANVAS)
  // ==========================================================================
  const confettiCanvas = document.getElementById("confetti-canvas");
  const confettiCtx = confettiCanvas.getContext("2d");
  let particles = [];
  let confettiRaf = null;

  function resizeConfettiCanvas() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    confettiCanvas.width = window.innerWidth * dpr;
    confettiCanvas.height = window.innerHeight * dpr;
    confettiCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  resizeConfettiCanvas();
  window.addEventListener("resize", resizeConfettiCanvas);

  const CONFETTI_COLORS = ["#ff5d9e", "#ffd84d", "#5de0a8", "#a78bfa", "#ff9a62", "#7dd3fc"];
  const CONFETTI_EMOJIS = ["💖", "🌸", "✨", "💛", "🎉"];

  function launchConfetti(count = 75) {
    const w = window.innerWidth;
    const h = window.innerHeight;

    for (let i = 0; i < count; i++) {
      const isEmoji = Math.random() < 0.25;
      particles.push({
        x: w * (0.15 + Math.random() * 0.7),
        y: h * (0.12 + Math.random() * 0.28),
        vx: (Math.random() - 0.5) * 11,
        vy: -Math.random() * 9 - 3,
        gravity: 0.24 + Math.random() * 0.12,
        size: isEmoji ? 18 + Math.random() * 10 : 7 + Math.random() * 7,
        rotation: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 0.22,
        color: CONFETTI_COLORS[Math.floor(Math.random() * CONFETTI_COLORS.length)],
        emoji: isEmoji ? CONFETTI_EMOJIS[Math.floor(Math.random() * CONFETTI_EMOJIS.length)] : null,
        alpha: 1,
        decay: 0.008 + Math.random() * 0.006
      });
    }

    if (!confettiRaf) {
      confettiRaf = requestAnimationFrame(tickConfetti);
    }
  }

  function tickConfetti() {
    confettiCtx.clearRect(0, 0, window.innerWidth, window.innerHeight);

    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.x += p.vx;
      p.y += p.vy;
      p.vy += p.gravity;
      p.vx *= 0.99;
      p.rotation += p.vRot;
      p.alpha -= p.decay;

      if (p.alpha <= 0 || p.y > window.innerHeight + 40) {
        particles.splice(i, 1);
        continue;
      }

      confettiCtx.save();
      confettiCtx.globalAlpha = Math.max(0, p.alpha);
      confettiCtx.translate(p.x, p.y);
      confettiCtx.rotate(p.rotation);

      if (p.emoji) {
        confettiCtx.font = `${p.size}px sans-serif`;
        confettiCtx.textAlign = "center";
        confettiCtx.textBaseline = "middle";
        confettiCtx.fillText(p.emoji, 0, 0);
      } else {
        confettiCtx.fillStyle = p.color;
        confettiCtx.fillRect(-p.size / 2, -p.size / 3, p.size, p.size * 0.65);
      }
      confettiCtx.restore();
    }

    if (particles.length > 0) {
      confettiRaf = requestAnimationFrame(tickConfetti);
    } else {
      confettiRaf = null;
    }
  }

  // ==========================================================================
  // 3. ЭКРАН 1: УБЕГАЮЩАЯ КНОПКА «НЕТ»
  // ==========================================================================
  function initIntro() {
    document.getElementById("intro-badge").textContent = cfg.intro.badge;
    document.getElementById("intro-title").textContent = cfg.intro.title;
    document.getElementById("intro-subtitle").textContent = cfg.intro.subtitle;
    document.getElementById("intro-question").textContent = cfg.intro.question;

    const btnYes = document.getElementById("btn-yes");
    const btnNo = document.getElementById("btn-no");
    const arena = document.getElementById("runaway-arena");
    const hint = document.getElementById("runaway-hint");

    btnYes.textContent = cfg.intro.yesButton;
    btnNo.textContent = cfg.intro.noButton;

    let escapeCount = 0;

    function moveNoButton(e) {
      if (e) e.preventDefault();

      const arenaRect = arena.getBoundingClientRect();
      const yesRect = btnYes.getBoundingClientRect();

      btnNo.classList.add("is-escaped");

      const texts = cfg.intro.noEscapeTexts;
      btnNo.textContent = texts[escapeCount % texts.length];
      escapeCount += 1;

      // Кнопка «ДА» чуть-чуть подрастает с каждой попыткой нажать «Нет»
      const yesScale = Math.min(1 + escapeCount * 0.04, 1.22);
      btnYes.style.transform = `scale(${yesScale})`;

      if (escapeCount >= 3) {
        hint.textContent = "Даже не пытайся, я всё продумал 😂";
      }

      const btnW = btnNo.offsetWidth || 130;
      const btnH = btnNo.offsetHeight || 50;
      const pad = 10;
      const maxX = Math.max(pad, arenaRect.width - btnW - pad);
      const maxY = Math.max(pad, arenaRect.height - btnH - pad);

      // Подбираем координаты так, чтобы не наехать на кнопку «ДА»
      const yesRelLeft = yesRect.left - arenaRect.left;
      const yesRelTop = yesRect.top - arenaRect.top;

      let bestX = pad;
      let bestY = pad;
      for (let attempt = 0; attempt < 20; attempt++) {
        const candX = pad + Math.random() * (maxX - pad);
        const candY = pad + Math.random() * (maxY - pad);

        const overlapsYes =
          candX < yesRelLeft + yesRect.width + 8 &&
          candX + btnW > yesRelLeft - 8 &&
          candY < yesRelTop + yesRect.height + 8 &&
          candY + btnH > yesRelTop - 8;

        bestX = candX;
        bestY = candY;
        if (!overlapsYes) break;
      }

      btnNo.style.left = `${bestX}px`;
      btnNo.style.top = `${bestY}px`;
    }

    btnNo.addEventListener("pointerenter", (e) => {
      if (e.pointerType === "mouse") moveNoButton(e);
    });
    btnNo.addEventListener("touchstart", moveNoButton, { passive: false });
    btnNo.addEventListener("click", moveNoButton);

    btnYes.addEventListener("click", () => {
      launchConfetti(90);
      setTimeout(() => {
        showScreen("screen-quiz");
        renderQuizQuestion(0);
      }, 320);
    });
  }

  // ==========================================================================
  // 4. ЭКРАН 2: МИНИ-КВИЗ
  // ==========================================================================
  let currentQuestionIndex = 0;

  function initQuiz() {
    document.getElementById("quiz-heading").textContent = cfg.quiz.title;
    document.getElementById("quiz-subheading").textContent = cfg.quiz.subtitle;
    document.getElementById("quiz-finish-title").textContent = cfg.quiz.finishTitle;
    document.getElementById("quiz-finish-subtitle").textContent = cfg.quiz.finishSubtitle;
    document.getElementById("btn-open-main").textContent = cfg.quiz.finishButton;

    document.getElementById("btn-quiz-next").addEventListener("click", () => {
      currentQuestionIndex += 1;
      if (currentQuestionIndex < cfg.quiz.questions.length) {
        renderQuizQuestion(currentQuestionIndex);
      } else {
        showQuizFinish();
      }
    });

    document.getElementById("btn-open-main").addEventListener("click", openMainCelebration);
  }

  function renderQuizQuestion(index) {
    currentQuestionIndex = index;
    const total = cfg.quiz.questions.length;
    const q = cfg.quiz.questions[index];

    document.getElementById("quiz-body").classList.remove("hidden");
    document.getElementById("quiz-finish").classList.add("hidden");

    document.getElementById("quiz-step-label").textContent = `Вопрос ${index + 1} из ${total}`;
    document.getElementById("quiz-progress").style.width = `${((index + 1) / total) * 100}%`;
    document.getElementById("quiz-question-text").textContent = q.question;

    const optionsWrap = document.getElementById("quiz-options");
    const feedbackBox = document.getElementById("quiz-feedback");
    const feedbackText = document.getElementById("quiz-feedback-text");
    const btnNext = document.getElementById("btn-quiz-next");

    optionsWrap.innerHTML = "";
    feedbackBox.className = "quiz-feedback hidden";
    btnNext.classList.add("hidden");

    q.options.forEach((opt) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "quiz-option";
      btn.textContent = opt.text;

      btn.addEventListener("click", () => {
        if (opt.correct) {
          btn.classList.add("is-correct");
          optionsWrap.querySelectorAll("button").forEach((b) => {
            b.disabled = true;
          });
          feedbackBox.className = "quiz-feedback is-good";
          feedbackText.textContent = opt.feedback;
          btnNext.textContent = index === total - 1 ? "К результату! 🎉" : "Дальше →";
          btnNext.classList.remove("hidden");
          launchConfetti(35);
        } else {
          btn.classList.remove("is-wrong");
          // Перезапуск анимации покачивания
          void btn.offsetWidth;
          btn.classList.add("is-wrong");
          feedbackBox.className = "quiz-feedback is-oops";
          feedbackText.textContent = opt.feedback;
        }
      });

      optionsWrap.appendChild(btn);
    });
  }

  function showQuizFinish() {
    document.getElementById("quiz-body").classList.add("hidden");
    document.getElementById("quiz-finish").classList.remove("hidden");
    document.getElementById("quiz-step-label").textContent = "Готово! ✨";
    document.getElementById("quiz-progress").style.width = "100%";
    launchConfetti(100);
  }

  // ==========================================================================
  // 5. ЭКРАН 3: ЖИВОЙ ТАЙМЕР + ПОЛАРОИДЫ + БАНОЧКА + СКРЕТЧ-КУПОНЫ + ПИСЬМО
  // ==========================================================================
  let mainInitialized = false;
  let scratchControllers = [];

  function openMainCelebration() {
    showScreen("screen-main");
    launchConfetti(110);

    if (!mainInitialized) {
      mainInitialized = true;
      initMainContent();
    }

    // Инициализируем канвасы скретч-карт, когда экран уже видим и имеет реальные размеры
    requestAnimationFrame(() => {
      scratchControllers.forEach((ctrl) => ctrl.ensurePainted());
    });
  }

  function initMainContent() {
    document.getElementById("main-her-name").textContent = cfg.herPetName;
    document.getElementById("footer-names").textContent = `${cfg.myName} ❤️ ${cfg.herName}`;

    startLiveTimer();
    buildPolaroids();
    initLoveJar();
    buildScratchCoupons();
    buildLetter();

    document.getElementById("btn-confetti-more").addEventListener("click", () => {
      launchConfetti(110);
    });

    document.getElementById("btn-replay-quiz").addEventListener("click", () => {
      showScreen("screen-quiz");
      renderQuizQuestion(0);
    });
  }

  // --- 5.1 Живой счётчик отношений ---
  function startLiveTimer() {
    const startTs = new Date(cfg.anniversaryDate).getTime();
    const elDays = document.getElementById("t-days");
    const elHours = document.getElementById("t-hours");
    const elMins = document.getElementById("t-mins");
    const elSecs = document.getElementById("t-secs");

    const lblDays = document.getElementById("t-days-label");
    const lblHours = document.getElementById("t-hours-label");
    const lblMins = document.getElementById("t-mins-label");
    const lblSecs = document.getElementById("t-secs-label");
    const statusBadge = document.getElementById("anniversary-status-badge");

    function update() {
      const diffMs = Math.max(0, Date.now() - startTs);
      const totalSeconds = Math.floor(diffMs / 1000);
      const days = Math.floor(totalSeconds / 86400);
      const hours = Math.floor((totalSeconds % 86400) / 3600);
      const mins = Math.floor((totalSeconds % 3600) / 60);
      const secs = totalSeconds % 60;

      elDays.textContent = days;
      elHours.textContent = pad2(hours);
      elMins.textContent = pad2(mins);
      elSecs.textContent = pad2(secs);

      lblDays.textContent = pluralRu(days, ["день", "дня", "дней"]);
      lblHours.textContent = pluralRu(hours, ["час", "часа", "часов"]);
      lblMins.textContent = pluralRu(mins, ["минута", "минуты", "минут"]);
      lblSecs.textContent = pluralRu(secs, ["секунда", "секунды", "секунд"]);

      if (days >= 365) {
        statusBadge.textContent = `🎉 Ура, нам уже ${cfg.yearsCount} год!`;
      } else {
        statusBadge.textContent = "⏳ Совсем скоро ровно год!";
      }
    }

    update();
    setInterval(update, 1000);
  }

  // --- 5.2 Переворачивающиеся 3D-полароиды (с поддержкой Roblox Edition) ---
  function createRobloxPlaceholder(photo) {
    const wrap = document.createElement("div");
    wrap.className = "polaroid-placeholder";
    wrap.innerHTML = `
      <div class="roblox-head" aria-hidden="true">
        <svg viewBox="0 0 64 64" width="52" height="52">
          <!-- Милое мультяшное лицо в стиле Roblox -->
          <circle cx="22" cy="25" r="4.2" fill="#2D2038"/>
          <circle cx="42" cy="25" r="4.2" fill="#2D2038"/>
          <path d="M18 17 Q22 14 26 17" stroke="#2D2038" stroke-width="3" fill="none" stroke-linecap="round"/>
          <path d="M38 17 Q42 14 46 17" stroke="#2D2038" stroke-width="3" fill="none" stroke-linecap="round"/>
          <path d="M20 40 Q32 50 45 38" stroke="#2D2038" stroke-width="3.6" fill="none" stroke-linecap="round"/>
        </svg>
      </div>
      <div class="placeholder-hint">Место для фото:<br><code>${photo.src}</code></div>
    `;
    return wrap;
  }

  function buildPolaroids() {
    const grid = document.getElementById("polaroid-grid");
    grid.innerHTML = "";

    cfg.photos.forEach((photo) => {
      const scene = document.createElement("div");
      scene.className = "polaroid-scene";
      scene.setAttribute("role", "button");
      scene.setAttribute("tabindex", "0");
      scene.setAttribute("aria-label", `${photo.frontCaption} — нажми, чтобы перевернуть`);

      const card = document.createElement("div");
      card.className = "polaroid-card";
      card.style.setProperty("--tilt", photo.tilt || "0deg");

      // Лицевая сторона
      const front = document.createElement("div");
      front.className = "polaroid-face polaroid-face--front";

      const badge = document.createElement("span");
      badge.className = `polaroid-badge ${photo.isRoblox ? "" : "polaroid-badge--love"}`;
      badge.textContent = photo.badge;
      front.appendChild(badge);

      const frame = document.createElement("div");
      frame.className = "polaroid-frame";

      const img = document.createElement("img");
      img.className = "polaroid-img";
      img.src = photo.src;
      img.alt = photo.frontCaption;
      img.loading = "lazy";
      img.addEventListener("error", () => {
        frame.innerHTML = "";
        frame.appendChild(createRobloxPlaceholder(photo));
      });
      frame.appendChild(img);
      front.appendChild(frame);

      const caption = document.createElement("p");
      caption.className = "polaroid-caption";
      caption.textContent = photo.frontCaption;
      front.appendChild(caption);

      const tapHint = document.createElement("span");
      tapHint.className = "polaroid-tap-hint";
      tapHint.textContent = "↻ нажми, чтобы перевернуть";
      front.appendChild(tapHint);

      // Обратная сторона
      const back = document.createElement("div");
      back.className = "polaroid-face polaroid-face--back";
      back.innerHTML = `
        <div class="polaroid-back-icon">${photo.isRoblox ? "🟨😏" : "💖✨"}</div>
        <h3 class="polaroid-back-title"></h3>
        <p class="polaroid-back-text"></p>
        <span class="polaroid-tap-hint">↻ нажми, чтобы вернуть фото</span>
      `;
      back.querySelector(".polaroid-back-title").textContent = photo.backTitle;
      back.querySelector(".polaroid-back-text").textContent = photo.backText;

      card.appendChild(front);
      card.appendChild(back);
      scene.appendChild(card);

      const toggleFlip = () => scene.classList.toggle("is-flipped");
      scene.addEventListener("click", toggleFlip);
      scene.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          toggleFlip();
        }
      });

      grid.appendChild(scene);
    });
  }

  // --- 5.3 Баночка причин, почему я тебя люблю ---
  function initLoveJar() {
    const reasons = cfg.loveReasons;
    const total = reasons.length;
    const jarBtn = document.getElementById("jar-button");
    const pullBtn = document.getElementById("btn-pull-reason");
    const noteEl = document.getElementById("reason-note");
    const textEl = document.getElementById("reason-text");
    const counterEl = document.getElementById("reason-counter");

    let deck = [];
    let openedCount = 0;

    function refillDeck() {
      deck = reasons.map((_, idx) => idx);
      for (let i = deck.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [deck[i], deck[j]] = [deck[j], deck[i]];
      }
    }

    refillDeck();
    counterEl.textContent = `Открыто: 0 из ${total}`;

    function pullNextReason() {
      if (deck.length === 0) {
        refillDeck();
        openedCount = 0;
      }

      const idx = deck.pop();
      openedCount += 1;

      jarBtn.classList.remove("is-shaking");
      noteEl.classList.remove("is-popping");
      void jarBtn.offsetWidth;
      jarBtn.classList.add("is-shaking");
      noteEl.classList.add("is-popping");

      textEl.textContent = reasons[idx];

      if (openedCount === total) {
        counterEl.textContent = `Ты открыла все ${total} записок! Можно почитать ещё раз 💛`;
        launchConfetti(60);
      } else {
        counterEl.textContent = `Открыто: ${openedCount} из ${total}`;
        if (openedCount % 5 === 0) launchConfetti(28);
      }
    }

    jarBtn.addEventListener("click", pullNextReason);
    pullBtn.addEventListener("click", pullNextReason);
  }

  // --- 5.4 Скретч-купоны (HTML5 Canvas для пальца и мыши) ---
  function buildScratchCoupons() {
    const grid = document.getElementById("coupons-grid");
    grid.innerHTML = "";
    scratchControllers = [];

    cfg.coupons.forEach((coupon) => {
      const card = document.createElement("div");
      card.className = "scratch-card";
      card.style.background = coupon.bg || "#ffffff";

      const content = document.createElement("div");
      content.className = "scratch-content";
      content.innerHTML = `
        <span class="coupon-label"></span>
        <div class="coupon-icon"></div>
        <h3 class="coupon-title"></h3>
        <p class="coupon-desc"></p>
        <span class="coupon-unlocked-tag">✅ Купон открыт!</span>
      `;
      content.querySelector(".coupon-label").textContent = coupon.label;
      content.querySelector(".coupon-icon").textContent = coupon.icon;
      content.querySelector(".coupon-title").textContent = coupon.title;
      content.querySelector(".coupon-desc").textContent = coupon.description;

      const canvas = document.createElement("canvas");
      canvas.className = "scratch-canvas";

      card.appendChild(content);
      card.appendChild(canvas);
      grid.appendChild(card);

      const controller = setupScratchCanvas(card, canvas, coupon.color || "#ff6b9d");
      scratchControllers.push(controller);
    });
  }

  function setupScratchCanvas(card, canvas, accentColor) {
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    let isDrawing = false;
    let isRevealed = false;
    let paintedWidth = 0;
    let lastPoint = null;
    let strokeCounter = 0;

    function paintCover() {
      const rect = card.getBoundingClientRect();
      if (rect.width < 10 || rect.height < 10) return;

      // Если уже открыто или ширина не изменилась — не перетираем прогресс
      if (isRevealed) return;
      if (paintedWidth && Math.abs(paintedWidth - rect.width) < 12) return;

      paintedWidth = rect.width;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(rect.width * dpr);
      canvas.height = Math.round(rect.height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      // Пастельный полосатый защитный слой
      ctx.globalCompositeOperation = "source-over";
      const grad = ctx.createLinearGradient(0, 0, rect.width, rect.height);
      grad.addColorStop(0, "#ffd8e8");
      grad.addColorStop(0.5, "#ffe9b8");
      grad.addColorStop(1, "#dfd6ff");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, rect.width, rect.height);

      // Диагональные полоски
      ctx.strokeStyle = "rgba(255, 255, 255, 0.45)";
      ctx.lineWidth = 10;
      for (let x = -rect.height; x < rect.width + rect.height; x += 26) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x + rect.height, rect.height);
        ctx.stroke();
      }

      // Цветная рамочка-бейдж внутри скретча
      const cx = rect.width / 2;
      const cy = rect.height / 2;

      ctx.fillStyle = accentColor;
      ctx.beginPath();
      ctx.arc(cx, cy - 26, 20, 0, Math.PI * 2);
      ctx.fill();
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = "#2d2038";
      ctx.stroke();

      ctx.fillStyle = "#ffffff";
      ctx.font = "900 18px Nunito, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("?", cx, cy - 25);

      ctx.fillStyle = "#2d2038";
      ctx.font = "900 17px Nunito, sans-serif";
      ctx.fillText("Потри пальцем ✨", cx, cy + 12);

      ctx.fillStyle = "#5c4b6b";
      ctx.font = "800 12px Nunito, sans-serif";
      ctx.fillText("Тут кое-что для тебя", cx, cy + 34);
    }

    function getLocalPoint(e) {
      const rect = canvas.getBoundingClientRect();
      return {
        x: e.clientX - rect.left,
        y: e.clientY - rect.top
      };
    }

    function scratchTo(point) {
      ctx.globalCompositeOperation = "destination-out";
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.lineWidth = 42;

      ctx.beginPath();
      if (lastPoint) {
        ctx.moveTo(lastPoint.x, lastPoint.y);
        ctx.lineTo(point.x, point.y);
      } else {
        ctx.moveTo(point.x, point.y);
        ctx.lineTo(point.x + 0.1, point.y + 0.1);
      }
      ctx.stroke();
      lastPoint = point;

      strokeCounter += 1;
      if (strokeCounter % 6 === 0) {
        checkScratchedPercent();
      }
    }

    function checkScratchedPercent() {
      if (isRevealed) return;
      const { width, height } = canvas;
      if (!width || !height) return;

      const data = ctx.getImageData(0, 0, width, height).data;
      let transparentPixels = 0;
      let sampledPixels = 0;
      // Проверяем каждый 16-й пиксель для максимальной скорости на телефонах
      for (let i = 3; i < data.length; i += 64) {
        sampledPixels += 1;
        if (data[i] < 128) transparentPixels += 1;
      }

      if (sampledPixels > 0 && transparentPixels / sampledPixels >= 0.44) {
        isRevealed = true;
        card.classList.add("is-revealed");
        launchConfetti(48);
      }
    }

    canvas.addEventListener("pointerdown", (e) => {
      if (isRevealed) return;
      isDrawing = true;
      canvas.setPointerCapture(e.pointerId);
      lastPoint = getLocalPoint(e);
      scratchTo(lastPoint);
    });

    canvas.addEventListener("pointermove", (e) => {
      if (!isDrawing || isRevealed) return;
      scratchTo(getLocalPoint(e));
    });

    const endStroke = () => {
      if (!isDrawing) return;
      isDrawing = false;
      lastPoint = null;
      checkScratchedPercent();
    };

    canvas.addEventListener("pointerup", endStroke);
    canvas.addEventListener("pointercancel", endStroke);

    window.addEventListener("resize", () => {
      if (!isRevealed) paintCover();
    });

    return {
      ensurePainted: paintCover
    };
  }

  // --- 5.5 Финальное письмо ---
  function buildLetter() {
    document.getElementById("letter-title").textContent = cfg.letter.title;
    const body = document.getElementById("letter-body");
    body.innerHTML = "";
    cfg.letter.paragraphs.forEach((text) => {
      const p = document.createElement("p");
      p.textContent = text;
      body.appendChild(p);
    });
    document.getElementById("letter-signature").textContent = cfg.letter.signature;
  }

  // ==========================================================================
  // 6. ЗАПУСК
  // ==========================================================================
  initIntro();
  initQuiz();
})();
