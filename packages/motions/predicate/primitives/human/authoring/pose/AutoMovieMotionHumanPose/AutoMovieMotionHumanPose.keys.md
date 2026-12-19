# src/primitives/human/authoring/pose/AutoMovieMotionHumanPose.ts#AutoMovieMotionHumanPose.keys

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Returns an IAutoMovieMotionHumanPartPoseKeys declaration { type: "poseKeys", props } or prepares it through src/internal/motion-compiler/composition/preparePoseKeys.ts#preparePoseKeys; the Motion compiler fits the keyed whole-body postures.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanPose.keys either emits the literal poseKeys declaration or hands the keys to the Motion compiler's preparePoseKeys service; key paths, tangents and range checks are computed only in the compiler.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanPose.keys declares: Returns an IAutoMovieMotionHumanPartPoseKeys declaration { type: "poseKeys", props } or prepares it through src/internal/motion-compiler/composition/preparePoseKeys.ts#preparePoseKeys; the Motion compiler fits the keyed whole-body postures. The public SDK feature harness in packages/motions/src/executable/cases/feature/checkMotionFeatureCase.test.ts compiles the public templates that reach it and judges the shared joint-range, clearance, continuity and balance laws.
