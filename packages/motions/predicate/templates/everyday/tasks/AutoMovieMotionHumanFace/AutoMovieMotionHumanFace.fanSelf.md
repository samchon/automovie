# src/templates/everyday/tasks/AutoMovieMotionHumanFace.ts#AutoMovieMotionHumanFace.fanSelf

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. Fans the face with a held fan or free hand: a held fan delegates to AutoMovieMotionHumanFace.handToFace with HABIT_ROWS.fanSelf and the authored outward distance, while a free hand calls AutoMovieMotionHumanEveryday.gesture with kind wave and count 6.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

AutoMovieMotionHumanFace.fanSelf selects the fan row or the wave gesture declaration, carrying the distance into the row data or count into the gesture parameters; the Motion compiler solves the resulting hand motion.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanFace.fanSelf declares: Fans the face with a held fan or free hand: a held fan delegates to AutoMovieMotionHumanFace.handToFace with HABIT_ROWS.fanSelf and the authored outward distance, while a free hand calls AutoMovieMotionHumanEveryday.gesture with kind wave and count 6. The public SDK feature cases in packages/motions/src/executable/cases/feature/faceRestFeatures.ts ("habit", "rest"); packages/motions/src/templates/everyday/tasks/AutoMovieMotionHumanFace.test.ts ("everyday hand to face", "Hand-to-face rows preserve their cues, dwell and displayed contact", "Drinking and phone acts keep prop custody and their authored clocks") compile it and judge the compiled result together with the shared joint-range, clearance, continuity and balance verdicts.
