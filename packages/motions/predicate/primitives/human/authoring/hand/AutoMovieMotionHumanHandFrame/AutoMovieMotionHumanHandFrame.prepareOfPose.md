# src/primitives/human/authoring/hand/AutoMovieMotionHumanHandFrame.ts#AutoMovieMotionHumanHandFrame.prepareOfPose

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It binds a hand surface to poses on the canonical body rig through the Motion body compiler's `posed` query and returns the reader prepared by `src/internal/motion-compiler/hand-frame/prepareHumanHandFrameOfPose.ts#prepareHumanHandFrameOfPose`.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It calls `src/compiler/AutoMovieMotionBodyCompiler.ts#AutoMovieMotionBodyCompiler.compile` for the literal `posed` query and invokes its result on the body. Bone composition and surface projection are the body compiler service's work; no calculation is kept here.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The source function `AutoMovieMotionHumanHandFrame.prepareOfPose` keeps its promise: Motion primitive. It binds a hand surface to poses on the canonical body rig through the Motion body compiler's `posed` query and returns the reader prepared by `src/internal/motion-compiler/hand-frame/prepareHumanHandFrameOfPose.ts#prepareHumanHandFrameOfPose`. The SDK test coverage in `packages/motions/src/internal/motion-compiler/composition/prepareHumanReachArm.test.ts` (a reached wall input binds once, holds the displayed palm and leaves on its own cue) and `packages/motions/src/primitives/human/authoring/contact/AutoMovieMotionHumanTrace.test.ts` (A swipe puts the index pad on the screen) and `packages/motions/src/templates/activity/sport/AutoMovieMotionHumanGymnastics.barSwing.test.ts` (draws off a dead hang on two offset grips and times complete bar cycles) exercises this function's declared outcome, its options and refusals, and the shared motion bounds of joint limits, clearance, continuity and determinism.
