# src/primitives/human/body/AutoMovieMotionHumanMeasure.ts#AutoMovieMotionHumanMeasure.leg

## @evidence ../../../../../src/primitives/human/body/AutoMovieMotionHumanMeasure.ts#AutoMovieMotionHumanMeasure.leg

Motion primitive. `leg` returns a length in metres. It forwards the body and the end name to the motion compiler's `packages/motions/src/internal/motion-compiler/body-measure/measureHumanLeg.ts#measureHumanLeg`, which sums thigh and shank and adds the ankle height for the sole. The primitive computes nothing.

`src/primitives/compiler/AutoMovieMotionBodyCompiler.ts#AutoMovieMotionBodyCompiler.compile` can select the `leg` query before a body is available. This call supplies the body immediately and returns the resulting length.
