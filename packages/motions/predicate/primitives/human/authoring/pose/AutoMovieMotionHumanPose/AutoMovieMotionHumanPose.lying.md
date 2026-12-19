# src/primitives/human/authoring/pose/AutoMovieMotionHumanPose.ts#AutoMovieMotionHumanPose.lying

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Returns the yaw, pitch and roll of a body lying at an authored heading and turn as src/compiler/AutoMovieMotionPoseCompiler.ts#AutoMovieMotionPoseCompiler compiles the `lying` query; the primitive passes the two angles to the compiler and computes nothing.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanPose.lying is one call to AutoMovieMotionPoseCompiler.compile({ type: "lying" }). The lying attitude and its -90 degree laid rotation belong to the pose compiler, which also uses them for lying key postures; the primitive holds no constant or product.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanPose.lying gives the attitude of a body lying at a heading and a turn about its long axis. The public SDK test packages/motions/src/primitives/human/authoring/pose/AutoMovieMotionHumanPose.test.ts ("heading, angles, risingAngles, lyingAngles and lying read root attitudes and fresh key angles") asserts that, composed by heading, lying at yaw 0 and turn 0 lays the long axis +Y level with the chest +Z facing up, and turn 180 lays the chest facing down.
