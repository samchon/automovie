# src/templates/everyday/tasks/AutoMovieMotionHumanFace.ts#AutoMovieMotionHumanFace.photograph

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. Brings a held camera to the viewfinder by delegating to AutoMovieMotionHumanFace.handToFace with HABIT_ROWS.photograph and PHOTOGRAPH_SITES point, other and lens aim data.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

AutoMovieMotionHumanFace.photograph separates the framing target and forwards the camera parameters with the cited site names to handToFace; playFaceTask emits the declarations and the Motion compiler solves the camera hold and shutter press.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanFace.photograph declares: Brings a held camera to the viewfinder by delegating to AutoMovieMotionHumanFace.handToFace with HABIT_ROWS.photograph and PHOTOGRAPH_SITES point, other and lens aim data. The public SDK test packages/motions/src/templates/everyday/tasks/AutoMovieMotionHumanFace.test.ts ("everyday hand to face", "Hand-to-face rows preserve their cues, dwell and displayed contact", "Drinking and phone acts keep prop custody and their authored clocks") exercises this behavior through the public SDK and checks the compiled result.
