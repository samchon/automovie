# src/templates/everyday/tasks/AutoMovieMotionHumanFace.ts#AutoMovieMotionHumanFace.smoke

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. Raises a cigarette to the lips by delegating to AutoMovieMotionHumanFace.handToFace with HABIT_ROWS.smoke and a cited 1.6 to 2.1 second hold range.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

AutoMovieMotionHumanFace.smoke composes handToFace with the smoke row and the sourced dwell range; playFaceTask declares the approach, mouth contact and return while the Motion compiler computes the motion.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanFace.smoke declares: Raises a cigarette to the lips by delegating to AutoMovieMotionHumanFace.handToFace with HABIT_ROWS.smoke and a cited 1.6 to 2.1 second hold range. The public SDK test packages/motions/src/templates/everyday/tasks/AutoMovieMotionHumanFace.test.ts ("everyday hand to face", "Hand-to-face rows preserve their cues, dwell and displayed contact", "Drinking and phone acts keep prop custody and their authored clocks") exercises this behavior through the public SDK and checks the compiled result.
