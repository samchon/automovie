# src/primitives/human/authoring/pose/AutoMovieMotionHumanPose.ts#AutoMovieMotionHumanPose.heading

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Returns the world root rotation of a posture's yaw, pitch and roll as src/compiler/AutoMovieMotionPoseCompiler.ts#AutoMovieMotionPoseCompiler compiles the `heading` query; the primitive passes the angles to the compiler and computes nothing.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanPose.heading is one call to AutoMovieMotionPoseCompiler.compile({ type: "heading" }). The quaternion composition belongs to the pose compiler; the primitive holds no product.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanPose.heading gives the root rotation a heading, pitch and roll make. The public SDK test packages/motions/src/primitives/human/authoring/pose/AutoMovieMotionHumanPose.test.ts ("heading, angles, risingAngles, lyingAngles and lying read root attitudes and fresh key angles") asserts a 90 degree heading turns the forward axis +Z onto the horizontal X axis with no rise, and that angles reads yaw 30, pitch 20 and roll -10 back from the heading they compose.
