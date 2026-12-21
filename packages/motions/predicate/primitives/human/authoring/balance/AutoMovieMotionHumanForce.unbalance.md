# src/primitives/human/authoring/balance/AutoMovieMotionHumanForce.ts#AutoMovieMotionHumanForce.unbalance

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Declares a partner-unbalancing exertion over an authored window and direction; the Motion compiler solves the off-balance transfer.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Wraps the caller's props directly in the literal `forceUnbalance` operation without evaluating partner balance.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The test `"pull and unbalance bind partner force windows over the declared sites and direction"` in `packages/motions/src/primitives/human/authoring/balance/AutoMovieMotionHumanForce.test.ts` constructs `AutoMovieMotionHumanForce.unbalance` alongside `pull` and checks its operation type before admitting through `AutoMovieCompiler.motion.program`. The combined test currently fails earlier on `pull.type` (`"exertForce"` vs `"forcePull"`).
