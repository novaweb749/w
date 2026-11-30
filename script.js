const card = document.getElementById('photoCard');
const hint = document.getElementById('dragHint');
const progressBar = document.getElementById('progressBar');
const sceneNumber = document.getElementById('sceneNumber');
const loader = document.getElementById('loader');
const scenes = [...document.querySelectorAll('.scene')];

const gsap = window.gsap;
const ScrollTrigger = window.ScrollTrigger;

let dragging = false;
let startX = 0;
let startY = 0;
let cardX = 0;
let cardY = 0;
let rotation = -3;
let lastX = 0;
let lastY = 0;
let lastTime = 0;
let velocityX = 0;
let velocityY = 0;
let dragMoved = false;

const clamp = (value, min, max) =>
  Math.min(Math.max(value, min), max);

function setCardTransform(x, y, angle) {
  cardX = x;
  cardY = y;
  rotation = angle;

  if (gsap) {
    gsap.set(card, {
      x,
      y,
      rotation: angle
    });
  } else {
    card.style.transform =
      `translate(${x}px, ${y}px) rotate(${angle}deg)`;
  }
}

function stopCardAnimation() {
  if (gsap) {
    gsap.killTweensOf(card);
  }
}

function returnCard() {
  if (gsap) {
    gsap.to(card, {
      x: 0,
      y: 0,
      rotation: -3,
      duration: 1.15,
      ease: 'elastic.out(1, 0.42)',
      overwrite: true
    });
  } else {
    card.style.transition =
      'transform 1s cubic-bezier(.2,1.7,.4,1)';
    card.style.transform = 'translate(0,0) rotate(-3deg)';

    setTimeout(() => {
      card.style.transition = '';
    }, 1100);
  }

  cardX = 0;
  cardY = 0;
  rotation = -3;
}

function throwCard(vx, vy) {
  const speed = Math.hypot(vx, vy);

  if (speed > 0.65) {
    const directionX = vx / speed;
    const directionY = vy / speed;

    const distance = clamp(speed * 230, 100, 480);
    const throwX = cardX + directionX * distance;
    const throwY = cardY + directionY * distance;
    const throwRotation = rotation + directionX * 45;

    if (gsap) {
      const timeline = gsap.timeline();

      timeline.to(card, {
        x: throwX,
        y: throwY,
        rotation: throwRotation,
        scale: .94,
        duration: .35,
        ease: 'power2.out'
      });

      timeline.to(card, {
        x: 0,
        y: 0,
        rotation: -3,
        scale: 1,
        duration: 1.35,
        ease: 'elastic.out(1, .38)'
      });
    } else {
      card.style.transition =
        'transform .35s ease-out';
      card.style.transform =
        `translate(${throwX}px, ${throwY}px) rotate(${throwRotation}deg) scale(.94)`;

      setTimeout(returnCard, 380);
    }

  } else {
    returnCard();
  }

  hint.style.opacity = '0';
}

card.addEventListener('pointerdown', (event) => {
  if (event.button !== undefined && event.button !== 0) return;

  stopCardAnimation();

  dragging = true;
  dragMoved = false;

  startX = event.clientX - cardX;
  startY = event.clientY - cardY;

  lastX = event.clientX;
  lastY = event.clientY;
  lastTime = performance.now();

  velocityX = 0;
  velocityY = 0;

  card.setPointerCapture(event.pointerId);
  card.classList.add('is-dragging');
  card.style.transition = 'none';

  hint.style.opacity = '0';
});

card.addEventListener('pointermove', (event) => {
  if (!dragging) return;

  const now = performance.now();
  const deltaTime = Math.max(now - lastTime, 1);

  const dx = event.clientX - startX;
  const dy = event.clientY - startY;

  velocityX = (event.clientX - lastX) / deltaTime;
  velocityY = (event.clientY - lastY) / deltaTime;

  lastX = event.clientX;
  lastY = event.clientY;
  lastTime = now;

  if (Math.abs(dx - cardX) > 2 || Math.abs(dy - cardY) > 2) {
    dragMoved = true;
  }

  const nextX = clamp(dx, -window.innerWidth * .65, window.innerWidth * .65);
  const nextY = clamp(dy, -window.innerHeight * .45, window.innerHeight * .45);

  const angle = -3 + nextX * .075;

  setCardTransform(nextX, nextY, angle);
});

function releaseCard(event) {
  if (!dragging) return;

  dragging = false;
  card.classList.remove('is-dragging');

  try {
    if (card.hasPointerCapture(event.pointerId)) {
      card.releasePointerCapture(event.pointerId);
    }
  } catch (error) {
    // Pointer may already have been released.
  }

  throwCard(velocityX, velocityY);
}

card.addEventListener('pointerup', releaseCard);
card.addEventListener('pointercancel', releaseCard);

// Drag card with mouse or touch
card.addEventListener('dragstart', event => {
  event.preventDefault();
});

// Scene counter and reading progress
const observer = new IntersectionObserver((entries) => {
  entries.forEach(entry => {
    if (!entry.isIntersecting) return;

    const index = scenes.indexOf(entry.target);

    if (index >= 0) {
      sceneNumber.textContent =
        String(index + 1).padStart(2, '0');

      progressBar.style.width =
        `${((index + 1) / scenes.length) * 100}%`;
    }
  });
}, {
  threshold: .55
});

scenes.forEach(scene => observer.observe(scene));

// Cinematic scroll animations
if (gsap && ScrollTrigger &&
    !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {

  gsap.registerPlugin(ScrollTrigger);

  // Opening scene
  gsap.from('.opening-content > *', {
    y: 55,
    opacity: 0,
    duration: 1.2,
    stagger: .18,
    ease: 'power3.out',
    delay: .3
  });

  gsap.to('.opening-image img', {
    scale: 1,
    ease: 'none',
    scrollTrigger: {
      trigger: '#start',
      start: 'top top',
      end: 'bottom top',
      scrub: 1
    }
  });

  // Card scene
  gsap.from('.card-heading > *', {
    x: 55,
    opacity: 0,
    duration: 1,
    stagger: .15,
    ease: 'power3.out',
    scrollTrigger: {
      trigger: '#card-scene',
      start: 'top 70%',
      once: true
    }
  });

  gsap.fromTo('.photo-card',
    {
      opacity: 0,
      y: 90,
      rotation: -12,
      scale: .85
    },
    {
      opacity: 1,
      y: 0,
      rotation: -3,
      scale: 1,
      duration: 1.3,
      ease: 'back.out(1.3)',
      scrollTrigger: {
        trigger: '#card-scene',
        start: 'top 70%',
        once: true
      }
    }
  );

  gsap.from('.drag-instruction', {
    opacity: 0,
    y: 15,
    duration: .8,
    delay: .4,
    scrollTrigger: {
      trigger: '#card-scene',
      start: 'top 70%',
      once: true
    }
  });

  // Brother scene
  gsap.from('.brother-content > *', {
    x: 65,
    opacity: 0,
    duration: 1.1,
    stagger: .18,
    ease: 'power3.out',
    scrollTrigger: {
      trigger: '#brother',
      start: 'top 65%',
      once: true
    }
  });

  gsap.to('.brother-photo img', {
    scale: 1,
    ease: 'none',
    scrollTrigger: {
      trigger: '#brother',
      start: 'top bottom',
      end: 'bottom top',
      scrub: 1
    }
  });

  // Words scene
  gsap.from('.words-content > *', {
    y: 50,
    opacity: 0,
    duration: 1,
    stagger: .2,
    ease: 'power3.out',
    scrollTrigger: {
      trigger: '#words',
      start: 'top 65%',
      once: true
    }
  });

  // Finale
  gsap.from('.finale-content > *', {
    y: 40,
    opacity: 0,
    scale: .97,
    duration: 1.2,
    stagger: .16,
    ease: 'power3.out',
    scrollTrigger: {
      trigger: '#finale',
      start: 'top 65%',
      once: true
    }
  });

  gsap.to('.finale-photo img', {
    scale: 1,
    ease: 'none',
    scrollTrigger: {
      trigger: '#finale',
      start: 'top bottom',
      end: 'bottom top',
      scrub: 1
    }
  });

  // Refresh measurements after images load
  window.addEventListener('load', () => {
    ScrollTrigger.refresh();
  });
}

// Replay experience
document.getElementById('replayButton').addEventListener('click', () => {
  window.scrollTo({
    top: 0,
    behavior: 'smooth'
  });
});

// Hide loader safely
function hideLoader() {
  loader.classList.add('hide');
}

if (document.readyState === 'complete') {
  setTimeout(hideLoader, 450);
} else {
  window.addEventListener('load', () => {
    setTimeout(hideLoader, 450);
  }, { once: true });
}

setTimeout(hideLoader, 4500);