# src/primitives/human/authoring/pose/AutoMovieMotionHumanFrame.ts#AutoMovieMotionHumanFrame.prepareSample

## @evidence ../../../../../../src/primitives/human/authoring/pose/AutoMovieMotionHumanFrame.ts#AutoMovieMotionHumanFrame.prepareSample

Motion primitive preparing a reader of a target's frame with its velocity, angular velocity and acceleration. It declares the `sample` query to `AutoMovieMotionFrameCompiler`, which takes the `sample` reader of `packages/motions/src/internal/reference-frames/prepareExternalHumanFrame.ts#prepareExternalHumanFrame` with the caller's target and delay.

The motion derivatives are computed by that frame reader when sampled. The primitive only declares the query and computes nothing.
