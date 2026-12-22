# src/templates/activity/sport/AutoMovieMotionHumanGymnastics.ts#AutoMovieMotionHumanGymnastics.handstand

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `Base.support` hands the weight from the soles to the palms and back, with posture keys at every change. The way out reads the way in backwards.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The folded and inverted postures and every second are given. Where the palms land and how the body balances over them is not written, so the compiler decides both.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `gymnastics-handstand` asks for hands down, inversion and release in order and for both palms bearing on the floor from `inverted` to `release`. It refuses until the postures are supplied, and feet above the head are not asked.

# src/templates/activity/sport/AutoMovieMotionHumanGymnastics.ts#AutoMovieMotionHumanGymnastics.tumble

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `Base.support` lists the contacts of a cartwheel, a round-off, a handspring or a vault in the order of the skill, with flights between them where the body leaves the ground.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Hand and foot marks, beat seconds and postures are the author's, and the kind only selects which contact begins and ends at which beat. The course is declared with a free balance, because the body passes over its hands without resting, and its path is the compiler's.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

No feature case tumbles. One has to ask, for each kind, that hands and feet bear in the skill's own order, that both leave the floor where a flight is declared, and that the gymnast ends standing on the marks.

# src/templates/activity/sport/AutoMovieMotionHumanGymnastics.ts#AutoMovieMotionHumanGymnastics.barSwing

## @evidence .agents/skills/contracts/templates.md#primitive-composition

A `Base.swing` about the held bar is the whole action, and its half periods are repeated phases of the clock. A second swing may cut in from `relax`.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Holds, amplitude, count, the draw's seconds and direction are given. A half period is a reference to the swing's own events, so gravity and the body time it in the compiler.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

No feature case plays this template. One has to ask that both hands keep the bar through every swing and that the body passes the bottom once in each half period.
