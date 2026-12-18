# src/primitives/human/authoring/pose/AutoMovieMotionHumanPose.ts#AutoMovieMotionHumanPose.prepareLower

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Prepares the grounded posture-lowering reader through src/compiler/AutoMovieMotionPoseCompiler.ts#AutoMovieMotionPoseCompiler.compile for the lower query with the optional least knee flexion; the Motion compiler lowers the root over planted legs.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanPose.prepareLower returns the compiler reader from AutoMovieMotionPoseCompiler.compile; it never computes foot reach or lowers a root itself.
