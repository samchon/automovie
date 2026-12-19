# src/primitives/human/posture/AutoMovieMotionHumanPosture.ts#AutoMovieMotionHumanPosture.prepareColliderPlacement

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion playback reader. Prepares the collider-frame reader for displayed bones through src/compiler/AutoMovieMotionPoseCompiler.ts#AutoMovieMotionPoseCompiler.compile for the placement query on the body.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanPosture.prepareColliderPlacement delegates to AutoMovieMotionPoseCompiler.compile and its placement service; it computes no collider transform locally.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanPosture.prepareColliderPlacement declares: Motion playback reader. Prepares the collider-frame reader for displayed bones through AutoMovieMotionPoseCompiler.compile for the placement query on the body. The public SDK test packages/motions/src/primitives/human/posture/AutoMovieMotionHumanPosture.test.ts ("prepareColliderPlacement places profile segments in order and omits absent bones") calls prepareColliderPlacement on a fixture body, checks every collider segment is placed in source order at the bone's world position plus its rotated offset with the authored shapes, and checks a partial displayed skeleton returns only the present chest colliders.
