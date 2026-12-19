# src/primitives/human/authoring/pose/AutoMovieMotionHumanPose.ts#AutoMovieMotionHumanPose.lying

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Returns yaw, pitch and roll for a lying body from the authored yaw and turn through Core axis-angle products with the fixed -90 degree lying constant and the same angle reader, as a posture parameter conversion.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanPose.lying calls AutoMovieCoreQuaternion.prepareAxisAngle/multiply and AutoMovieMotionHumanPose.angles on its two authored angles; it touches no body, prop or scene and computes only the stated parameter quaternion.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanPose.lying gives the attitude of a body lying at a heading and a turn about its long axis. The public SDK test packages/motions/src/primitives/human/authoring/pose/AutoMovieMotionHumanPose.test.ts ("heading, angles, risingAngles, lyingAngles and lying read root attitudes and fresh key angles") asserts that, composed by heading, lying at yaw 0 and turn 0 lays the long axis +Y level with the chest +Z facing up, and turn 180 lays the chest facing down.
