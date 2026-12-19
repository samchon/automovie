# src/primitives/human/authoring/pose/AutoMovieMotionHumanPose.ts#AutoMovieMotionHumanPose.angles

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Converts a root rotation to yaw, pitch and roll through src/internal/body-kinematics/humanPostureHeadingAngles.ts#humanPostureHeadingAngles, a fixed-axis decomposition of the supplied quaternion alone.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanPose.angles calls compiler-shared humanPostureHeadingAngles, which rotates the three basis axes with AutoMovieCoreQuaternion and applies the documented atan2/asin formulas and gimbal branch; it reads no body, scene or neighbour and performs only input-parameter conversion.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanPose.angles declares: Converts a root rotation to yaw, pitch and roll through src/internal/body-kinematics/humanPostureHeadingAngles.ts#humanPostureHeadingAngles, a fixed-axis decomposition of the supplied quaternion alone. The public SDK test packages/motions/src/primitives/human/authoring/pose/AutoMovieMotionHumanPose.test.ts ("a planted foot stays on its goal while the root is lowered to reach it", "the hip reader puts both hip joints where the resolved posture shows them", "a carried posture turns and moves with its frame, its heading included") exercises this behavior through the public SDK and checks the compiled result.
