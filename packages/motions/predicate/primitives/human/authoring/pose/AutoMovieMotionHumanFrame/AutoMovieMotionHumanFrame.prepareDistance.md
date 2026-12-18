# src/primitives/human/authoring/pose/AutoMovieMotionHumanFrame.ts#AutoMovieMotionHumanFrame.prepareDistance

## @evidence ../../../../../../src/primitives/human/authoring/pose/AutoMovieMotionHumanFrame.ts#AutoMovieMotionHumanFrame.prepareDistance

Motion primitive preparing a distance reader between two targets. It declares the `separation` query to `AutoMovieMotionFrameCompiler`, which selects `packages/motions/src/internal/motion-compiler/frame/prepareHumanReferenceDistance.ts#prepareHumanReferenceDistance`.

The service prepares both frames with `packages/motions/src/internal/reference-frames/prepareReferenceFrameAt.ts#prepareReferenceFrameAt`, reads them at the requested second, gathers both findings and returns the core distance between their origins. The primitive computes nothing.
