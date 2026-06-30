/* ============================================================
   THE LEGACY JOURNEY — SCRIPT
   Organized by feature: setup → scroll engine → section animations
   → mini-games / easter eggs → utilities
   ============================================================ */

document.addEventListener('DOMContentLoaded', () => {

  /* ----------------------------------------------------------
     0. REGISTER GSAP PLUGINS
  ---------------------------------------------------------- */
  gsap.registerPlugin(ScrollTrigger);

  /* ----------------------------------------------------------
     1. LOADING SCREEN
     Hides once fonts are ready (or after a minimum show time,
     so it never feels like a flash).
  ---------------------------------------------------------- */
  const loadingScreen = document.getElementById('loading-screen');
  const MIN_LOAD_TIME = 1400;
  const loadStart = Date.now();

  function hideLoader() {
    const elapsed = Date.now() - loadStart;
    const remaining = Math.max(0, MIN_LOAD_TIME - elapsed);
    setTimeout(() => {
      loadingScreen.classList.add('loaded');
      // Refresh ScrollTrigger once layout is fully visible/stable
      ScrollTrigger.refresh();
    }, remaining);
  }

  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(hideLoader);
  } else {
    hideLoader();
  }
  // Safety net in case fonts.ready never resolves
  setTimeout(hideLoader, 3500);

  /* ----------------------------------------------------------
     2. LENIS SMOOTH SCROLL — drives GSAP ScrollTrigger
  ---------------------------------------------------------- */
  let lenis;
  try {
    lenis = new Lenis({
      duration: 1.1,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
      smoothTouch: false, // keep native touch scroll on mobile for responsiveness
    });

    lenis.on('scroll', ScrollTrigger.update);

    gsap.ticker.add((time) => {
      lenis.raf(time * 1000);
    });
    gsap.ticker.lagSmoothing(0);
  } catch (e) {
    // If Lenis fails to load for any reason, native scroll still works fine.
    console.warn('Lenis failed to initialize, falling back to native scroll.', e);
  }

  // Expose a helper to scroll to top / replay, used by multiple buttons
  function scrollToTop() {
    if (lenis) {
      lenis.scrollTo(0, { duration: 1.6 });
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }

  /* ----------------------------------------------------------
     3. JOURNEY PROGRESS BAR
  ---------------------------------------------------------- */
  const progressFill = document.getElementById('journey-progress-fill');
  const progressBar = document.getElementById('journey-progress');

  function updateProgress() {
    const scrollTop = window.scrollY;
    const docHeight = document.documentElement.scrollHeight - window.innerHeight;
    const pct = docHeight > 0 ? Math.min(100, (scrollTop / docHeight) * 100) : 0;
    progressFill.style.width = pct + '%';
    progressBar.setAttribute('aria-valuenow', Math.round(pct));
  }
  window.addEventListener('scroll', updateProgress, { passive: true });
  updateProgress();

  /* ----------------------------------------------------------
     4. SCROLL-TO-TOP / REPLAY BUTTON VISIBILITY
  ---------------------------------------------------------- */
  const scrollTopBtn = document.getElementById('scroll-top-btn');
  window.addEventListener('scroll', () => {
    if (window.scrollY > window.innerHeight * 0.6) {
      scrollTopBtn.classList.add('visible');
    } else {
      scrollTopBtn.classList.remove('visible');
    }
  }, { passive: true });
  scrollTopBtn.addEventListener('click', scrollToTop);

  /* ----------------------------------------------------------
     5. SOUND TOGGLE (optional ambient sound, OFF by default)
     No external audio files are bundled — this toggle simply
     reflects user intent/state so it's ready if sound is added.
  ---------------------------------------------------------- */
  const soundToggle = document.getElementById('sound-toggle');
  let soundOn = false;
  soundToggle.addEventListener('click', () => {
    soundOn = !soundOn;
    soundToggle.setAttribute('aria-pressed', String(soundOn));
    soundToggle.querySelector('.sound-icon').textContent = soundOn ? '🔊' : '🔇';
  });

  /* ----------------------------------------------------------
     6. DUST PARTICLES (Technician section ambient motion)
  ---------------------------------------------------------- */
  const dustContainer = document.getElementById('dust-particles');
  if (dustContainer) {
    const DUST_COUNT = 18;
    for (let i = 0; i < DUST_COUNT; i++) {
      const dot = document.createElement('span');
      const left = Math.random() * 100;
      const delay = Math.random() * 8;
      const duration = 6 + Math.random() * 6;
      dot.style.left = left + '%';
      dot.style.bottom = '0%';
      dot.style.animationDelay = delay + 's';
      dot.style.animationDuration = duration + 's';
      dustContainer.appendChild(dot);
    }
  }

  /* ============================================================
     7. OPENING SEQUENCE — garage door opens, truck headlights on,
        title reveals, all tied to scroll progress within #opening
     ============================================================ */
  const openingSection = document.getElementById('opening');
  const garagePanels = document.querySelectorAll('.garage-panel');
  const headlightLeft = document.getElementById('headlight-left');
  const headlightRight = document.getElementById('headlight-right');
  const beamLeft = document.querySelector('.beam-left');
  const beamRight = document.querySelector('.beam-right');
  const openingCopy = document.querySelector('.opening-copy');

  // Garage door panels lift away as user scrolls through the opening section
  gsap.timeline({
    scrollTrigger: {
      trigger: openingSection,
      start: 'top top',
      end: '60% top',
      scrub: 0.6,
    }
  })
    .to(garagePanels[0], { y: '-110%', duration: 1 }, 0)
    .to(garagePanels[1], { y: '-110%', duration: 1 }, 0.08)
    .to(garagePanels[2], { y: '110%', duration: 1 }, 0.08)
    .to(garagePanels[3], { y: '110%', duration: 1 }, 0.16)
    .to([headlightLeft, headlightRight], { className: '+=lit', duration: 0.1 }, 0.3)
    .to([beamLeft, beamRight], { className: '+=beam-on', duration: 0.1 }, 0.32)
    .to(openingCopy, { opacity: 0, y: -40, duration: 0.6 }, 0.45);

  /* ----------------------------------------------------------
     7b. SECRET WORKSHOP EASTER EGG
     Clicking the truck headlights 5 times reveals a hidden message.
  ---------------------------------------------------------- */
  let headlightClicks = 0;
  const secretMessage = document.getElementById('secret-message');
  const truckRig = document.getElementById('truck-rig');

  function registerHeadlightClick() {
    headlightClicks++;
    // tiny pulse feedback on every click so it feels responsive even before the reveal
    gsap.fromTo(truckRig, { scale: 1 }, { scale: 1.03, duration: 0.12, yoyo: true, repeat: 1 });
    if (headlightClicks >= 5) {
      secretMessage.classList.add('show');
      headlightClicks = 0; // allow re-triggering for fun
      setTimeout(() => secretMessage.classList.remove('show'), 4000);
    }
  }
  [headlightLeft, headlightRight].forEach(el => {
    el.style.pointerEvents = 'auto';
    el.style.cursor = 'pointer';
    el.addEventListener('click', registerHeadlightClick);
  });
  truckRig.addEventListener('click', registerHeadlightClick);

  /* ============================================================
     8. THE TECHNICIAN SECTION
     ============================================================ */

  // Floating tools drift gently and respond to scroll with parallax
  gsap.utils.toArray('.float-tool').forEach((tool, i) => {
    gsap.to(tool, {
      y: '+=18',
      duration: 2.4 + i * 0.3,
      ease: 'sine.inOut',
      yoyo: true,
      repeat: -1,
    });
    gsap.to(tool, {
      y: (i % 2 === 0 ? '-=60' : '-=30'),
      ease: 'none',
      scrollTrigger: {
        trigger: '#technician',
        start: 'top bottom',
        end: 'bottom top',
        scrub: true,
      }
    });
  });

  // Tool cards: reveal on scroll + simple "wisdom" tap feedback
  const TOOL_MESSAGES = {
    solver: "Give him a problem. Watch him take it apart, piece by piece, until it's solved.",
    way: "Dead end? He finds the side door. There's always a way through.",
    mode: "Calm under pressure. Reads the situation, runs the fix, moves to the next call.",
    different: "Same tools as everyone else. Different results, every time."
  };
  gsap.utils.toArray('.tool-card').forEach((card, i) => {
    gsap.from(card, {
      opacity: 0,
      y: 30,
      duration: 0.7,
      ease: 'power2.out',
      scrollTrigger: {
        trigger: card,
        start: 'top 85%',
      },
      delay: i * 0.05,
    });
    card.addEventListener('click', () => {
      const key = card.dataset.tool;
      const bubble = document.getElementById('dad-joke-bubble');
      // Reuse the dad-joke bubble channel for tool wisdom too, so there's
      // only one floating message surface — keeps the UI calm.
      bubble.textContent = TOOL_MESSAGES[key];
      bubble.classList.add('show');
      clearTimeout(bubble._hideTimer);
      bubble._hideTimer = setTimeout(() => bubble.classList.remove('show'), 4500);
      gsap.fromTo(card, { scale: 1 }, { scale: 0.96, duration: 0.1, yoyo: true, repeat: 1 });
    });
  });

  /* ----------------------------------------------------------
     8b. TOOLBOX EASTER EGG — click toolbox to open drawers
  ---------------------------------------------------------- */
  const DRAWER_WISDOM = [
    { label: 'TOP DRAWER', text: "Measure twice. Complain once. Then fix it anyway." },
    { label: 'MIDDLE DRAWER', text: "There's no problem duct tape can't at least improve." },
    { label: 'BOTTOM DRAWER', text: "If it's not broken, you're not trying hard enough to fix it for fun." },
    { label: 'SECRET COMPARTMENT', text: "Real talk: the job's done when it's done right, not just done." },
  ];
  const toolboxTrigger = document.getElementById('toolbox-trigger');
  const toolboxModal = document.getElementById('toolbox-modal');
  const toolboxClose = document.getElementById('toolbox-close');
  const drawerList = document.getElementById('drawer-list');

  function openToolbox() {
    drawerList.innerHTML = '';
    DRAWER_WISDOM.forEach((d, i) => {
      const item = document.createElement('div');
      item.className = 'drawer-item';
      item.style.opacity = '0';
      item.innerHTML = `<span>${d.label}</span>${d.text}`;
      drawerList.appendChild(item);
      gsap.to(item, { opacity: 1, y: 0, duration: 0.4, delay: i * 0.12, ease: 'power2.out' });
    });
    toolboxModal.classList.add('open');
    toolboxModal.setAttribute('aria-hidden', 'false');
  }
  function closeToolbox() {
    toolboxModal.classList.remove('open');
    toolboxModal.setAttribute('aria-hidden', 'true');
  }
  toolboxTrigger.addEventListener('click', openToolbox);
  toolboxClose.addEventListener('click', closeToolbox);
  toolboxModal.addEventListener('click', (e) => {
    if (e.target === toolboxModal) closeToolbox();
  });

  /* ============================================================
     9. GAME DAY TUNNEL — three worlds + mini interactions
     ============================================================ */

  // Gentle reveal for each world as it scrolls into view
  gsap.utils.toArray('.world-content').forEach((content) => {
    gsap.from(content, {
      opacity: 0,
      y: 40,
      duration: 0.9,
      ease: 'power2.out',
      scrollTrigger: { trigger: content, start: 'top 75%' }
    });
  });

  /* ----- EAGLES: Football Toss Mini Interaction ----- */
  const footballObj = document.getElementById('football-obj');
  const targetZone = document.getElementById('target-zone');

  function tossFootball() {
    const startRect = footballObj.getBoundingClientRect();
    const endRect = targetZone.getBoundingClientRect();
    const flying = document.createElement('div');
    flying.className = 'flying-football';
    flying.textContent = '🏈';
    flying.style.left = startRect.left + startRect.width / 2 - 20 + 'px';
    flying.style.top = startRect.top + startRect.height / 2 - 20 + 'px';
    document.body.appendChild(flying);

    const dx = (endRect.left + endRect.width / 2) - (startRect.left + startRect.width / 2);
    const dy = (endRect.top + endRect.height / 2) - (startRect.top + startRect.height / 2);

    gsap.to(flying, {
      x: dx,
      y: dy - 60,
      rotation: 540,
      duration: 0.7,
      ease: 'power1.in',
      onComplete: () => {
        gsap.to(flying, {
          y: '+=60',
          duration: 0.25,
          ease: 'power1.in',
          onComplete: () => {
            flying.remove();
            targetZone.classList.add('hit');
            gsap.fromTo(targetZone, { scale: 1 }, { scale: 1.15, duration: 0.2, yoyo: true, repeat: 1 });
            setTimeout(() => targetZone.classList.remove('hit'), 1200);
          }
        });
      }
    });
  }
  footballObj.addEventListener('click', tossFootball);
  footballObj.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); tossFootball(); } });

  /* ----- LAKERS: Basketball Shot (3 clicks → lights + confetti) ----- */
  const basketballObj = document.getElementById('basketball-obj');
  const confettiField = document.getElementById('confetti-field');
  const lakersWorld = document.querySelector('.lakers-world');

  function spawnConfetti() {
    const colors = ['#f5b800', '#4a2884', '#ffffff'];
    for (let i = 0; i < 40; i++) {
      const piece = document.createElement('div');
      piece.className = 'confetti-piece';
      piece.style.left = Math.random() * 100 + '%';
      piece.style.background = colors[Math.floor(Math.random() * colors.length)];
      piece.style.opacity = '1';
      confettiField.appendChild(piece);
      gsap.fromTo(piece,
        { y: -20, rotation: 0, opacity: 1 },
        {
          y: window.innerHeight * 0.9,
          rotation: 360 + Math.random() * 360,
          x: (Math.random() - 0.5) * 200,
          opacity: 0,
          duration: 2 + Math.random() * 1.5,
          ease: 'power1.in',
          onComplete: () => piece.remove()
        }
      );
    }
  }

  basketballObj.addEventListener('click', () => {
    let clicks = parseInt(basketballObj.dataset.clicks || '0', 10) + 1;
    basketballObj.dataset.clicks = clicks;
    gsap.fromTo(basketballObj, { y: 0 }, { y: -24, duration: 0.18, yoyo: true, repeat: 1, ease: 'power1.out' });
    if (clicks >= 3) {
      lakersWorld.classList.add('lit-up');
      gsap.fromTo('.lakers-world .spotlight', { opacity: 0.6 }, { opacity: 1.4, duration: 0.3, yoyo: true, repeat: 3 });
      spawnConfetti();
      basketballObj.dataset.clicks = '0';
    }
  });

  /* ----- DODGERS: Baseball Home Run (fireworks) ----- */
  const baseballObj = document.getElementById('baseball-obj');
  const fireworksField = document.getElementById('fireworks-field');
  const scoreboardText = document.getElementById('scoreboard');

  function spawnFireworks() {
    const colors = ['#3e7bff', '#ffffff', '#1a4fb0', '#ffb347'];
    const burstCount = 3;
    for (let b = 0; b < burstCount; b++) {
      const cx = 20 + Math.random() * 60;
      const cy = 20 + Math.random() * 30;
      setTimeout(() => {
        for (let i = 0; i < 24; i++) {
          const spark = document.createElement('div');
          spark.className = 'firework-spark';
          spark.style.left = cx + '%';
          spark.style.top = cy + '%';
          spark.style.background = colors[Math.floor(Math.random() * colors.length)];
          fireworksField.appendChild(spark);
          const angle = (i / 24) * Math.PI * 2;
          const dist = 60 + Math.random() * 60;
          gsap.fromTo(spark,
            { opacity: 1, scale: 1 },
            {
              x: Math.cos(angle) * dist,
              y: Math.sin(angle) * dist,
              opacity: 0,
              scale: 0.3,
              duration: 1 + Math.random() * 0.4,
              ease: 'power2.out',
              onComplete: () => spark.remove()
            }
          );
        }
      }, b * 280);
    }
  }
  baseballObj.addEventListener('click', () => {
    gsap.fromTo(baseballObj, { scale: 1 }, { scale: 1.3, duration: 0.15, yoyo: true, repeat: 1 });
    scoreboardText.querySelector('.scoreboard-text').classList.add('lit');
    spawnFireworks();
    setTimeout(() => scoreboardText.querySelector('.scoreboard-text').classList.remove('lit'), 2000);
  });

  /* ============================================================
     10. STRENGTH ROOM
     ============================================================ */

  // Text lines reveal on scroll
  gsap.utils.toArray('.strength-line').forEach((line, i) => {
    gsap.to(line, {
      opacity: 1,
      y: 0,
      duration: 0.8,
      ease: 'power2.out',
      scrollTrigger: { trigger: line, start: 'top 80%' },
      delay: i * 0.15,
    });
  });

  // Barbell plates "rise" subtly with scroll progress through the section
  gsap.to('.barbell', {
    y: -30,
    ease: 'none',
    scrollTrigger: {
      trigger: '#strength',
      start: 'top bottom',
      end: 'bottom top',
      scrub: true,
    }
  });
  gsap.to(['.gym-light.beam-1', '.gym-light.beam-2'], {
    opacity: 0.6,
    duration: 2,
    ease: 'sine.inOut',
    yoyo: true,
    repeat: -1,
  });

  /* ----- Gym Strength Meter: click or hold dumbbell to fill ----- */
  const dumbbellBtn = document.getElementById('dumbbell-btn');
  const meterFill = document.getElementById('meter-fill');
  const meterLabel = document.getElementById('meter-label');
  let meterValue = 0;
  let holdInterval = null;

  const METER_MESSAGES = [
    { at: 0, text: 'HOLD TO BUILD STRENGTH' },
    { at: 30, text: 'WARMING UP...' },
    { at: 60, text: 'FEELING IT NOW' },
    { at: 90, text: 'ALMOST THERE' },
    { at: 100, text: "THAT'S DAD STRENGTH 💪" },
  ];

  function updateMeterLabel() {
    let msg = METER_MESSAGES[0].text;
    for (const m of METER_MESSAGES) {
      if (meterValue >= m.at) msg = m.text;
    }
    meterLabel.textContent = msg;
  }

  function growMeter() {
    meterValue = Math.min(100, meterValue + 4);
    meterFill.style.width = meterValue + '%';
    updateMeterLabel();
    if (meterValue >= 100) {
      gsap.fromTo(dumbbellBtn, { scale: 1 }, { scale: 1.2, duration: 0.2, yoyo: true, repeat: 1 });
      stopHold();
      setTimeout(() => {
        meterValue = 0;
        meterFill.style.width = '0%';
        updateMeterLabel();
      }, 1500);
    }
  }
  function startHold() {
    if (holdInterval) return;
    holdInterval = setInterval(growMeter, 90);
  }
  function stopHold() {
    clearInterval(holdInterval);
    holdInterval = null;
  }
  dumbbellBtn.addEventListener('mousedown', startHold);
  dumbbellBtn.addEventListener('touchstart', (e) => { e.preventDefault(); startHold(); }, { passive: false });
  ['mouseup', 'mouseleave', 'touchend', 'touchcancel'].forEach(evt => {
    dumbbellBtn.addEventListener(evt, stopHold);
  });
  // Also allow a simple click to add a small bump, for accessibility / non-hold users
  dumbbellBtn.addEventListener('click', growMeter);

  /* ============================================================
     11. BROTHERHOOD / FATHERHOOD — three paths merge into one
     ============================================================ */
  const brotherhoodSection = document.getElementById('brotherhood');
  const sonPaths = document.querySelectorAll('.son-path');
  const unityPath = document.querySelector('.unity-path');
  const mergePoint = document.querySelector('.merge-point');

  gsap.timeline({
    scrollTrigger: {
      trigger: brotherhoodSection,
      start: 'top 70%',
      end: 'bottom 60%',
      scrub: 0.8,
    }
  })
    .to(sonPaths, { strokeDashoffset: 0, duration: 1, stagger: 0.15 }, 0)
    .to(mergePoint, { className: '+=active', duration: 0.1 }, 0.6)
    .to(unityPath, { strokeDashoffset: 0, duration: 1 }, 0.65);

  /* ============================================================
     12. LEGACY ROOM — symbols float in, assemble into family silhouette
     ============================================================ */
  const legacySection = document.getElementById('legacy');
  const legacySymbols = document.querySelectorAll('.legacy-symbol');
  const fatherSilhouette = document.getElementById('father-silhouette');
  const finalMessage = document.querySelector('.final-message');
  const replayBtn = document.getElementById('replay-btn');

  gsap.timeline({
    scrollTrigger: {
      trigger: legacySection,
      start: 'top 75%',
      end: 'top 15%',
      scrub: 0.8,
    }
  })
    .to(legacySymbols, { opacity: 1, scale: 1.1, duration: 1, stagger: 0.08 }, 0)
    .to(legacySymbols, { opacity: 0, scale: 0.4, duration: 1, stagger: 0.05 }, 0.55)
    .to(fatherSilhouette, { opacity: 1, scale: 1, duration: 1 }, 0.6);

  gsap.from(finalMessage, {
    opacity: 0,
    y: 30,
    duration: 1,
    ease: 'power2.out',
    scrollTrigger: { trigger: finalMessage, start: 'top 85%' }
  });
  gsap.from(replayBtn, {
    opacity: 0,
    y: 20,
    duration: 0.8,
    ease: 'power2.out',
    scrollTrigger: { trigger: replayBtn, start: 'top 90%' }
  });

  replayBtn.addEventListener('click', scrollToTop);

  /* ============================================================
     13. DAD JOKE GENERATOR (floating widget, available throughout)
     ============================================================ */
  const DAD_JOKES = [
    "Why don't scientists trust atoms? Because they make up everything.",
    "I'm reading a book on anti-gravity. It's impossible to put down.",
    "What do you call a fish with no eyes? A fsh.",
    "I used to be a baker, but I couldn't make enough dough.",
    "Why did the scarecrow win an award? He was outstanding in his field.",
    "What do you call a factory that makes okay products? A satisfactory.",
    "I only know 25 letters of the alphabet. I don't know y.",
    "Why don't eggs tell jokes? They'd crack each other up.",
    "I'm on a seafood diet. I see food and I eat it.",
    "What did the ocean say to the beach? Nothing, it just waved.",
    "Why can't you give Elsa a balloon? She'll let it go.",
    "I would tell you a chemistry joke, but I know I wouldn't get a reaction.",
    "Why did the golfer bring two pairs of pants? In case he got a hole in one.",
    "What's a tornado's favorite game? Twister.",
    "How does a penguin build its house? Igloos it together.",
  ];
  const dadJokeBtn = document.getElementById('dad-joke-btn');
  const dadJokeBubble = document.getElementById('dad-joke-bubble');
  let lastJokeIndex = -1;

  dadJokeBtn.addEventListener('click', () => {
    let idx;
    do { idx = Math.floor(Math.random() * DAD_JOKES.length); } while (idx === lastJokeIndex && DAD_JOKES.length > 1);
    lastJokeIndex = idx;
    dadJokeBubble.textContent = DAD_JOKES[idx];
    dadJokeBubble.classList.add('show');
    clearTimeout(dadJokeBubble._hideTimer);
    dadJokeBubble._hideTimer = setTimeout(() => dadJokeBubble.classList.remove('show'), 5000);
  });

  /* ============================================================
     14. FINAL SAFETY REFRESH
     Ensures ScrollTrigger measurements are accurate after all
     dynamic content (fonts, images) has settled.
     ============================================================ */
  window.addEventListener('load', () => ScrollTrigger.refresh());

}); // end DOMContentLoaded
