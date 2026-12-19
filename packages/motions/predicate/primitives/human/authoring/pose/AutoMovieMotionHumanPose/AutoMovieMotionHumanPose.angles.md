# src/primitives/human/authoring/pose/AutoMovieMotionHumanPose.ts#AutoMovieMotionHumanPose.angles

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Returns a root rotation's yaw, pitch and roll as src/compiler/AutoMovieMotionPoseCompiler.ts#AutoMovieMotionPoseCompiler compiles the `angles` query; the primitive passes the rotation to the compiler and computes nothing.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanPose.angles is one call to AutoMovieMotionPoseCompiler.compile({ type: "angles" }). The decomposition belongs to the pose compiler; the primitive holds no formula.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanPose.angles reads a root rotation's heading, pitch and roll. The public SDK test packages/motions/src/primitives/human/authoring/pose/AutoMovieMotionHumanPose.test.ts ("heading, angles, risingAngles, lyingAngles and lying read root attitudes and fresh key angles") asserts the rotation heading composes from yaw 30, pitch 20 and roll -10 reads back as yaw 30, pitch 20 and roll -10 within 1e-9 degrees.
