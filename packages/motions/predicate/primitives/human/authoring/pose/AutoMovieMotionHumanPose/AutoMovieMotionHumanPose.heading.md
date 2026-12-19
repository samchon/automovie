# src/primitives/human/authoring/pose/AutoMovieMotionHumanPose.ts#AutoMovieMotionHumanPose.heading

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Composes a posture's yaw, pitch and roll into a world root quaternion through src/internal/body-kinematics/humanPostureHeading.ts#humanPostureHeading, using Core quaternion products on the three input angles only.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanPose.heading calls compiler-shared humanPostureHeading, which combines YAW, PITCH and ROLL components and normalizes the result; it depends on no body or scene and performs only the declared parameter composition.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanPose.heading declares: Composes a posture's yaw, pitch and roll into a world root quaternion through src/internal/body-kinematics/humanPostureHeading.ts#humanPostureHeading, using Core quaternion products on the three input angles only. The public SDK test packages/motions/src/primitives/human/authoring/pose/AutoMovieMotionHumanPose.test.ts ("a planted foot stays on its goal while the root is lowered to reach it", "the hip reader puts both hip joints where the resolved posture shows them", "a carried posture turns and moves with its frame, its heading included") exercises this behavior through the public SDK and checks the compiled result.
