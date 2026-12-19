# src/primitives/human/authoring/pose/AutoMovieMotionHumanPose.ts#AutoMovieMotionHumanPose.root

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Returns an IAutoMovieMotionHumanPartPoseKeys root-channel declaration or prepares it through src/internal/motion-compiler/composition/preparePoseRoot.ts#preparePoseRoot; the Motion compiler fits the rigid root and attitude path.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanPose.root emits only the root-channel poseKeys declaration for composition or delegates the prepared form to the Motion compiler's preparePoseRoot service; no interpolation or velocity check happens here.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanPose.root declares: Returns an IAutoMovieMotionHumanPartPoseKeys root-channel declaration or prepares it through src/internal/motion-compiler/composition/preparePoseRoot.ts#preparePoseRoot; the Motion compiler fits the rigid root and attitude path. The public SDK feature harness in packages/motions/src/executable/cases/feature/checkMotionFeatureCase.test.ts compiles the public templates that reach it and judges the shared joint-range, clearance, continuity and balance laws.
