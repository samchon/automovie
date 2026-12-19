# src/primitives/human/authoring/pose/AutoMovieMotionHumanPose.ts#AutoMovieMotionHumanPose.heading

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Composes a posture's yaw, pitch and roll into a world root quaternion through src/internal/body-kinematics/humanPostureHeading.ts#humanPostureHeading, using Core quaternion products on the three input angles only.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanPose.heading calls compiler-shared humanPostureHeading, which combines YAW, PITCH and ROLL components and normalizes the result; it depends on no body or scene and performs only the declared parameter composition.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanPose.heading gives the root rotation a heading, pitch and roll make. The public SDK test packages/motions/src/primitives/human/authoring/pose/AutoMovieMotionHumanPose.test.ts ("heading, angles, risingAngles, lyingAngles and lying read root attitudes and fresh key angles") asserts a 90 degree heading turns the forward axis +Z onto the horizontal X axis with no rise, and that angles reads yaw 30, pitch 20 and roll -10 back from the heading they compose.
