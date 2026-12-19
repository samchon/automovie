# src/primitives/human/authoring/pose/AutoMovieMotionHumanPose.ts#AutoMovieMotionHumanPose.prepareResolve

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Prepares the posture-to-pose resolver through src/compiler/AutoMovieMotionPoseCompiler.ts#AutoMovieMotionPoseCompiler.compile for the resolve query and optional base pose; the Motion compiler clamps joints and fits limb and digit goals.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanPose.prepareResolve forwards to AutoMovieMotionPoseCompiler.compile and returns its resolver; two-bone fits, range clamps and digit placements run only in the compiler service.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanPose.prepareResolve declares: Prepares the posture-to-pose resolver through src/compiler/AutoMovieMotionPoseCompiler.ts#AutoMovieMotionPoseCompiler.compile for the resolve query and optional base pose; the Motion compiler clamps joints and fits limb and digit goals. The public SDK test packages/motions/src/primitives/human/authoring/pose/AutoMovieMotionHumanPose.test.ts ("a planted foot stays on its goal while the root is lowered to reach it", "the hip reader puts both hip joints where the resolved posture shows them", "a carried posture turns and moves with its frame, its heading included"); packages/motions/src/primitives/human/body/AutoMovieMotionHumanBody.test.ts ("a narrowed body holds a joint inside its narrowed range and leaves the rest free") exercises this behavior through the public SDK and checks the compiled result.
