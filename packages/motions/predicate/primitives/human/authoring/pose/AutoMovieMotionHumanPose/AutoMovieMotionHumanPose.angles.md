# src/primitives/human/authoring/pose/AutoMovieMotionHumanPose.ts#AutoMovieMotionHumanPose.angles

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Converts a root rotation to yaw, pitch and roll through src/internal/body-kinematics/humanPostureHeadingAngles.ts#humanPostureHeadingAngles, a fixed-axis decomposition of the supplied quaternion alone.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanPose.angles calls compiler-shared humanPostureHeadingAngles, which rotates the three basis axes with AutoMovieCoreQuaternion and applies the documented atan2/asin formulas and gimbal branch; it reads no body, scene or neighbour and performs only input-parameter conversion.
