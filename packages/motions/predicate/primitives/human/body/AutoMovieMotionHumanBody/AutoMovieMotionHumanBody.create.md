# src/primitives/human/body/AutoMovieMotionHumanBody.ts#AutoMovieMotionHumanBody.create

## @evidence ../../../../../src/primitives/human/body/AutoMovieMotionHumanBody.ts#AutoMovieMotionHumanBody.create

Motion primitive. `create` returns a performer's prepared `IAutoMovieMotionHumanBody`. It calls the local `createResult` with the rig, profile, measures and sex, throws a `RangeError` carrying the first finding's reason when that fails, and returns the value otherwise. The preparation is `packages/motions/src/internal/motion-compiler/body/createHumanBody.ts#createHumanBody`, a motion compiler service; the primitive derives nothing.

`createResult` binds the skeleton to the `create` plan from `src/primitives/compiler/AutoMovieMotionBodyCompiler.ts#AutoMovieMotionBodyCompiler.compile`. The wrapper unwraps the body or throws the first refusal.
