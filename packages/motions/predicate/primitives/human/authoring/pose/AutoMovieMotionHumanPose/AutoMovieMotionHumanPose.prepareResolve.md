# src/primitives/human/authoring/pose/AutoMovieMotionHumanPose.ts#AutoMovieMotionHumanPose.prepareResolve

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Prepares the posture-to-pose resolver through src/compiler/AutoMovieMotionPoseCompiler.ts#AutoMovieMotionPoseCompiler.compile for the resolve query and optional base pose; the Motion compiler clamps joints and fits limb and digit goals.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanPose.prepareResolve forwards to AutoMovieMotionPoseCompiler.compile and returns its resolver; two-bone fits, range clamps and digit placements run only in the compiler service.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanPose.prepareResolve resolves a posture into a pose within the joints' ranges. The public SDK test packages/motions/src/primitives/human/authoring/pose/AutoMovieMotionHumanPose.test.ts ("prepareResolve clamps a joint past its range and prepareHips puts both hip joints where the resolved posture shows them") asserts a head flexed 400 degrees and one flexed 500 degrees resolve to the same pose, the range's end, and uses the resolved pose to place the hips; "prepareLower lowers the root until both planted feet reach their goals" reads both feet from the pose it resolves.
