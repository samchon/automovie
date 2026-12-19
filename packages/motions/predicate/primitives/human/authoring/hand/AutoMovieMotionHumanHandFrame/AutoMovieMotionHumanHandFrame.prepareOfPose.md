# src/primitives/human/authoring/hand/AutoMovieMotionHumanHandFrame.ts#AutoMovieMotionHumanHandFrame.prepareOfPose

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It binds a hand surface to poses on the canonical body rig through the Motion body compiler's `posed` query and returns the reader prepared by `src/internal/motion-compiler/hand-frame/prepareHumanHandFrameOfPose.ts#prepareHumanHandFrameOfPose`.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It calls `src/compiler/AutoMovieMotionBodyCompiler.ts#AutoMovieMotionBodyCompiler.compile` for the literal `posed` query and invokes its result on the body. Bone composition and surface projection are the body compiler service's work; no calculation is kept here.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanHandFrame.prepareOfPose: Motion primitive. It binds a hand surface to poses on the canonical body rig through the Motion body compiler's `posed` query and returns the reader prepared by `src/internal/motion-compiler/hand-frame/prepareHumanHandFrameOfPose.ts#prepareHumanHandFrameOfPose`. The public SDK test `packages/motions/src/internal/motion-compiler/composition/prepareHumanReachArm.test.ts` ("a reached wall input binds once, holds the displayed palm and leaves on its own cue") exercises `AutoMovieMotionHumanHandFrame.prepareOfPose` directly and asserts that a reached wall input binds once, holds the displayed palm and leaves on its own cue.
