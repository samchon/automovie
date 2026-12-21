# src/primitives/human/authoring/balance/AutoMovieMotionHumanBalance.ts#AutoMovieMotionHumanBalance.keep

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It returns a `balanceKeep` operation naming the shifting part, its authored weight and ramps and the window, so the Motion compiler keeps the centre of mass over the bearing soles.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It wraps the caller's props directly in the typed `balanceKeep` declaration and calls no private helper, solver or body reader; all centre-of-mass evaluation belongs to the compiler.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The passing test `"keep declares hips, trunk and zero-weight balance constraints with optional ramps"` in `packages/motions/src/primitives/human/authoring/balance/AutoMovieMotionHumanBalance.test.ts` constructs `AutoMovieMotionHumanBalance.keep` with `hips`, `trunk`, optional ramps, and weight zero, verifies the emitted `balanceKeep` declaration, and admits each declaration through `AutoMovieCompiler.motion.program`. Played centre-of-mass placement over bearing soles is not exercised by this unit test.
