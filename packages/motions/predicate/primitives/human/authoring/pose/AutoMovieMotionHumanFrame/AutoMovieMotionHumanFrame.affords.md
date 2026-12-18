# src/primitives/human/authoring/pose/AutoMovieMotionHumanFrame.ts#AutoMovieMotionHumanFrame.affords

## @evidence ../../../../../../src/primitives/human/authoring/pose/AutoMovieMotionHumanFrame.ts#AutoMovieMotionHumanFrame.affords

The immediate boolean form binds the compiled conditions to this occurrence, where the prop and its holder are available. `src/primitives/compiler/AutoMovieMotionFrameCompiler.ts#AutoMovieMotionFrameCompiler.compile` selects the service from a context-free IQuery and returns the binder.

The prop and requested conditions form the affords operand of `src/internal/motion-compiler/compileHumanFrameQuery.ts#compileHumanFrameQuery`. Its boolean service `src/internal/reference-frames/readHumanPropReferenceConditions.ts#readHumanPropReferenceConditions` resolves the holder and prop at film time, checks named sites and compares articulation travel with the applicable angular or linear tolerance.
