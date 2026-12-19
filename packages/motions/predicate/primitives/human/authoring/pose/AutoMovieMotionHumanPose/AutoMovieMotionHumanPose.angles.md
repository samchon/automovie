# src/primitives/human/authoring/pose/AutoMovieMotionHumanPose.ts#AutoMovieMotionHumanPose.angles

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Converts a root rotation to yaw, pitch and roll through src/internal/body-kinematics/humanPostureHeadingAngles.ts#humanPostureHeadingAngles, a fixed-axis decomposition of the supplied quaternion alone.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanPose.angles calls compiler-shared humanPostureHeadingAngles, which rotates the three basis axes with AutoMovieCoreQuaternion and applies the documented atan2/asin formulas and gimbal branch; it reads no body, scene or neighbour and performs only input-parameter conversion.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanPose.angles reads a root rotation's heading, pitch and roll. The public SDK test packages/motions/src/primitives/human/authoring/pose/AutoMovieMotionHumanPose.test.ts ("heading, angles, risingAngles, lyingAngles and lying read root attitudes and fresh key angles") asserts the rotation heading composes from yaw 30, pitch 20 and roll -10 reads back as yaw 30, pitch 20 and roll -10 within 1e-9 degrees.
