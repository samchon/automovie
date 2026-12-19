# src/primitives/human/authoring/custody/AutoMovieMotionHumanCustody.ts#AutoMovieMotionHumanCustody.juggle

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares both hands juggling props in an authored siteswap with height, dwell and count; the Motion compiler plans every throw, flight and catch.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It calls no helper and returns the literal `custodyJuggle` operation containing the pattern and props.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The source function `AutoMovieMotionHumanCustody.juggle` keeps its promise: Motion primitive. It declares both hands juggling props in an authored siteswap with height, dwell and count; the Motion compiler plans every throw, flight and catch. The SDK cases in `packages/motions/src/executable/cases/feature/jugglingFeatures.ts` (juggling-two-balls-31) exercise this declaration through the compiled template paths that use it, including the shared motion bounds of joint limits, clearance, continuity and determinism.
