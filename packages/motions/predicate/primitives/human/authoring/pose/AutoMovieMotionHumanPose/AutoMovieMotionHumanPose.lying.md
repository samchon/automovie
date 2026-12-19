# src/primitives/human/authoring/pose/AutoMovieMotionHumanPose.ts#AutoMovieMotionHumanPose.lying

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Returns yaw, pitch and roll for a lying body from the authored yaw and turn through Core axis-angle products with the fixed -90 degree lying constant and the same angle reader, as a posture parameter conversion.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanPose.lying calls AutoMovieCoreQuaternion.prepareAxisAngle/multiply and AutoMovieMotionHumanPose.angles on its two authored angles; it touches no body, prop or scene and computes only the stated parameter quaternion.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanPose.lying declares: Returns yaw, pitch and roll for a lying body from the authored yaw and turn through Core axis-angle products with the fixed -90 degree lying constant and the same angle reader, as a posture parameter conversion. The public SDK test packages/motions/src/primitives/human/authoring/pose/AutoMovieMotionHumanPose.test.ts ("a planted foot stays on its goal while the root is lowered to reach it", "the hip reader puts both hip joints where the resolved posture shows them", "a carried posture turns and moves with its frame, its heading included"); packages/motions/src/templates/everyday/tasks/AutoMovieMotionHumanTasks.test.ts ("tasks work craft plans", "held tool strokes", "refuses missing sites, collapsed pulls and simultaneous digit keys") exercises this behavior through the public SDK and checks the compiled result.
