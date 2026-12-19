# src/templates/everyday/tasks/AutoMovieMotionHumanFace.ts#AutoMovieMotionHumanFace.photographPlaying

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. Returns an IAutoMovieMotionHumanPlaying declaration named photograph with the photograph template, authored params and the PHOTOGRAPH_SITES handle, point, lens aim and support presentation.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

AutoMovieMotionHumanFace.photographPlaying builds only the playing record and presentation declaration from PHOTOGRAPH_SITES data and parameters; no camera pose or reach is computed.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanFace.photographPlaying declares: Returns an IAutoMovieMotionHumanPlaying declaration named photograph with the photograph template, authored params and the PHOTOGRAPH_SITES handle, point, lens aim and support presentation. The public SDK test packages/motions/src/templates/everyday/tasks/AutoMovieMotionHumanFace.test.ts ("everyday hand to face", "Hand-to-face rows preserve their cues, dwell and displayed contact", "Drinking and phone acts keep prop custody and their authored clocks") exercises this behavior through the public SDK and checks the compiled result.
