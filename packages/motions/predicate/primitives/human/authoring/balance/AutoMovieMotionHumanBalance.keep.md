# src/primitives/human/authoring/balance/AutoMovieMotionHumanBalance.ts#AutoMovieMotionHumanBalance.keep

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It returns a balanceKeep operation naming the shifting part, its authored weight and ramps and the window, so the Motion compiler keeps the centre of mass over the bearing soles.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It wraps the caller's props directly in the typed balanceKeep declaration and calls no private helper, solver or body reader; all centre-of-mass evaluation belongs to the compiler.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanBalance.keep declares: It returns a balanceKeep operation naming the shifting part, its authored weight and ramps and the window, so the Motion compiler keeps the centre of mass over the bearing soles. The public SDK test packages/motions/src/primitives/human/authoring/balance/AutoMovieMotionHumanBalance.test.ts ("AutoMovieMotionHumanBalance declarations", "keep brings the centre of mass over the bearing soles under a lean") compiles AutoMovieMotionHumanBalance.keep with hips and trunk corrections, checks the centre of mass over the sole bounds, weight-zero behaviour, weight and ramp refusals, and shared verdicts and determinism.
