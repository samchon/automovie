# src/primitives/human/posture/AutoMovieMotionHumanPosture.ts#AutoMovieMotionHumanPosture.prepareColliderPlacement

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion playback reader. Prepares the collider-frame reader for displayed bones through src/compiler/AutoMovieMotionPoseCompiler.ts#AutoMovieMotionPoseCompiler.compile for the placement query on the body.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanPosture.prepareColliderPlacement delegates to AutoMovieMotionPoseCompiler.compile and its placement service; it computes no collider transform locally.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanPosture.prepareColliderPlacement declares: Motion playback reader. Prepares the collider-frame reader for displayed bones through src/compiler/AutoMovieMotionPoseCompiler.ts#AutoMovieMotionPoseCompiler.compile for the placement query on the body. No valid public SDK feature-promise test currently exercises this function, so its promise and shared-law checks remain open.
