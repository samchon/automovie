# src/templates/interaction/handling/AutoMovieMotionHumanHandling.ts#AutoMovieMotionHumanHandling.play

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The score binds pitches, onset times and tuning with optional instrument support and pedal contacts.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

AutoMovieMotionHumanHandling.play binds authored values to public declarations. The compiler owns admission, timing, physical constraints and playback.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The test `"handling play declares the authored score on the instrument"` in `packages/motions/src/templates/interaction/handling/AutoMovieMotionHumanHandling.remaining.test.ts` checks that `AutoMovieMotionHumanHandling.play` emits a `voice` operand with `decisive: "play"` and compiles through `AutoMovieCompiler.motion.program`. Staged instrument key/string playback and contact measurement are covered by scene checks (`SCENE_FINGERS`), not by this unit test.
