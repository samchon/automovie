# src/primitives/human/authoring/pose/AutoMovieMotionHumanPose.ts#AutoMovieMotionHumanPose.prepareResolve

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Prepares the posture-to-pose resolver through src/compiler/AutoMovieMotionPoseCompiler.ts#AutoMovieMotionPoseCompiler.compile for the resolve query and optional base pose; the Motion compiler clamps joints and fits limb and digit goals.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanPose.prepareResolve forwards to AutoMovieMotionPoseCompiler.compile and returns its resolver; two-bone fits, range clamps and digit placements run only in the compiler service.
