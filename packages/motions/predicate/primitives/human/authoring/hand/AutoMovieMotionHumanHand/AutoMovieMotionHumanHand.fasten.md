# src/primitives/human/authoring/hand/AutoMovieMotionHumanHand.ts#AutoMovieMotionHumanHand.fasten

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares a thumb and index buttoning or zipping a fastener with `pinched` and `fastened` events; the Motion compiler solves the grip and slider travel.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It calls no helper and returns the `handFasten` operation carrying the props verbatim.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The source function `AutoMovieMotionHumanHand.fasten` keeps its promise: Motion primitive. It declares a thumb and index buttoning or zipping a fastener with `pinched` and `fastened` events; the Motion compiler solves the grip and slider travel. The SDK cases in `packages/motions/src/executable/cases/feature/fastenFeatures.ts` (dress-separating-zip-close, dress-zip-*, dress-button-*) exercise this declaration through the compiled template paths that use it, including the shared motion bounds of joint limits, clearance, continuity and determinism.
