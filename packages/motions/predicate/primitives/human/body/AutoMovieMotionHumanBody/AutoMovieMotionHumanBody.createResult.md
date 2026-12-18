# src/primitives/human/body/AutoMovieMotionHumanBody.ts#AutoMovieMotionHumanBody.createResult

## @evidence ../../../../../src/primitives/human/body/AutoMovieMotionHumanBody.ts#AutoMovieMotionHumanBody.createResult

Motion primitive. `createResult` returns an `IAutoMovieResult` of the prepared body, forwarding the rig, profile, measures and sex to the motion compiler's `packages/motions/src/internal/motion-compiler/body/createHumanBody.ts#createHumanBody`. Rest joints, surfaces, chains, mass, colliders, the upright and relaxed stance solves and the deferred properties are all computed there. The primitive computes nothing.

`src/primitives/compiler/AutoMovieMotionBodyCompiler.ts#AutoMovieMotionBodyCompiler.compile` selects `create` from the profile, generator measures and sex. Applying the resulting plan to the skeleton starts preparation. This convenience call binds immediately.
