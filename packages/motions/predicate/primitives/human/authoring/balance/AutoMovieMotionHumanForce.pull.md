# src/primitives/human/authoring/balance/AutoMovieMotionHumanForce.ts#AutoMovieMotionHumanForce.pull

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Declares a sustained pulling force on a partner over an authored window and direction; the Motion compiler solves the exertion and reaction.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Builds the literal force-exertion operation from the caller's props without computing loads or poses.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The test `"pull and unbalance bind partner force windows over the declared sites and direction"` in `packages/motions/src/primitives/human/authoring/balance/AutoMovieMotionHumanForce.test.ts` constructs `AutoMovieMotionHumanForce.pull` and checks its operation type and force props before calling `AutoMovieCompiler.motion.program`. The test currently fails because `pull` emits `type: "exertForce"` while the test asserts `"forcePull"`.
