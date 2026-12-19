# src/primitives/human/authoring/pose/AutoMovieMotionHumanPose.ts#AutoMovieMotionHumanPose.lyingAngles

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Returns fresh copies of the cited lying key joint angles from src/internal/floor-support/recovery/LIE_DOWN_POSES.ts#LIE_DOWN_POSES for supine, prone, lateralLeft and lateralRight; the Motion compiler poses the joints.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanPose.lyingAngles only structuredClones the four stored joint tables; it performs no pose solve or interpolation and retains the provisional data table for the compiler.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanPose.lyingAngles declares: Returns fresh copies of the cited lying key joint angles from src/internal/floor-support/recovery/LIE_DOWN_POSES.ts#LIE_DOWN_POSES for supine, prone, lateralLeft and lateralRight; the Motion compiler poses the joints. The public SDK test packages/motions/src/primitives/human/authoring/pose/AutoMovieMotionHumanPose.test.ts ("a planted foot stays on its goal while the root is lowered to reach it", "the hip reader puts both hip joints where the resolved posture shows them", "a carried posture turns and moves with its frame, its heading included"); packages/motions/src/templates/everyday/tasks/AutoMovieMotionHumanTasks.test.ts ("tasks work craft plans", "held tool strokes", "refuses missing sites, collapsed pulls and simultaneous digit keys") exercises this behavior through the public SDK and checks the compiled result.
