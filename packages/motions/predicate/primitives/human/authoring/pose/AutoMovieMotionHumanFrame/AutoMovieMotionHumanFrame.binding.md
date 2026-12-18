# src/primitives/human/authoring/pose/AutoMovieMotionHumanFrame.ts#AutoMovieMotionHumanFrame.binding

## @evidence ../../../../../../src/primitives/human/authoring/pose/AutoMovieMotionHumanFrame.ts#AutoMovieMotionHumanFrame.binding

The single-sample binding primitive passes the entire IBindingProps to `src/internal/motion-compiler/compileHumanFrameQuery.ts#compileHumanFrameQuery`. Its local sampleBinding asks `src/internal/reference-frames/prepareReferenceBoardBindings.ts#prepareReferenceBoardBindings` to assign the feet and samples that reader at the declared second. The compiler returns the IBindingResult directly.
