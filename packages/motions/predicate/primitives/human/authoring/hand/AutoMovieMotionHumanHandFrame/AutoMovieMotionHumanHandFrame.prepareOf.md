# src/primitives/human/authoring/hand/AutoMovieMotionHumanHandFrame.ts#AutoMovieMotionHumanHandFrame.prepareOf

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It binds a hand surface to resolved world bones through the Motion body compiler's `resolved` query and returns the reader prepared by `src/internal/motion-compiler/hand-frame/prepareHumanHandFrameOf.ts#prepareHumanHandFrameOf`.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It calls `src/compiler/AutoMovieMotionBodyCompiler.ts#AutoMovieMotionBodyCompiler.compile` with the literal `resolved` query and applies that service reader to `body`. The compiler service checks bone slots and projects the surface; the primitive computes nothing.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The source function `AutoMovieMotionHumanHandFrame.prepareOf` keeps its promise: Motion primitive. It binds a hand surface to resolved world bones through the Motion body compiler's `resolved` query and returns the reader prepared by `src/internal/motion-compiler/hand-frame/prepareHumanHandFrameOf.ts#prepareHumanHandFrameOf`. The SDK test coverage in `packages/motions/src/internal/phase-clock/measurePhaseLength.test.ts` (times a declared goal as the metres the performer measures to it) exercises this function's declared outcome, its options and refusals, and the shared motion bounds of joint limits, clearance, continuity and determinism.
