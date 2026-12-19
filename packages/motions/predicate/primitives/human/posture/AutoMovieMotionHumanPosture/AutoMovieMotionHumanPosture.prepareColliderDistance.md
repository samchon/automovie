# src/primitives/human/posture/AutoMovieMotionHumanPosture.ts#AutoMovieMotionHumanPosture.prepareColliderDistance

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion playback reader. Prepares the signed segment-distance binder for displayed bones through src/compiler/AutoMovieMotionPoseCompiler.ts#AutoMovieMotionPoseCompiler.compile for the distance query on the body.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanPosture.prepareColliderDistance returns the compiler's prepared distance reader from AutoMovieMotionPoseCompiler.compile; neutral shapes, placement sharing and distance queries all belong to the compiler service.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanPosture.prepareColliderDistance declares: Motion playback reader. Prepares the signed segment-distance binder for displayed bones through src/compiler/AutoMovieMotionPoseCompiler.ts#AutoMovieMotionPoseCompiler.compile for the distance query on the body. No valid public SDK feature-promise test currently exercises this function, so its promise and shared-law checks remain open.
