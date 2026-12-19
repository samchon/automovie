# src/primitives/human/posture/AutoMovieMotionHumanPosture.ts#AutoMovieMotionHumanPosture.prepareColliderDistance

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion playback reader. Prepares the signed segment-distance binder for displayed bones through src/compiler/AutoMovieMotionPoseCompiler.ts#AutoMovieMotionPoseCompiler.compile for the distance query on the body.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanPosture.prepareColliderDistance returns the compiler's prepared distance reader from AutoMovieMotionPoseCompiler.compile; neutral shapes, placement sharing and distance queries all belong to the compiler service.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanPosture.prepareColliderDistance declares: Motion playback reader. Prepares the signed segment-distance binder for displayed bones through AutoMovieMotionPoseCompiler.compile for the distance query on the body. The public SDK test packages/motions/src/primitives/human/posture/AutoMovieMotionHumanPosture.test.ts ("prepareColliderDistance gives signed point and segment distances that repeat on the same bones") calls prepareColliderDistance on displayed bones, checks a point inside the chest gives a finite nonpositive distance while a far point gives a distance above one metre, checks a segment spanning near the body is no farther than the far point, and checks repeating the query returns the same distance and bone.
