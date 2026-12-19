# src/primitives/human/authoring/pose/AutoMovieMotionHumanPose.ts#AutoMovieMotionHumanPose.prepareLower

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Prepares the grounded posture-lowering reader through src/compiler/AutoMovieMotionPoseCompiler.ts#AutoMovieMotionPoseCompiler.compile for the lower query with the optional least knee flexion; the Motion compiler lowers the root over planted legs.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanPose.prepareLower returns the compiler reader from AutoMovieMotionPoseCompiler.compile; it never computes foot reach or lowers a root itself.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanPose.prepareLower lowers a posture until its planted feet reach their goals. The public SDK test packages/motions/src/primitives/human/authoring/pose/AutoMovieMotionHumanPose.test.ts ("prepareLower lowers the root until both planted feet reach their goals") raises the standing posture's root 0.1 m and asserts the lowered root is below the raised one and each foot of the resolved pose lies within the film site tolerance of its entered leg goal.
