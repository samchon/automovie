# src/primitives/human/authoring/pose/AutoMovieMotionHumanFrame.ts#AutoMovieMotionHumanFrame.prepareRelative

## @evidence ../../../../../../src/primitives/human/authoring/pose/AutoMovieMotionHumanFrame.ts#AutoMovieMotionHumanFrame.prepareRelative

The target and base are fixed operands. Binding builds both readers for the current action without choosing a sample time. `src/primitives/compiler/AutoMovieMotionFrameCompiler.ts#AutoMovieMotionFrameCompiler.compile` selects the service from a context-free IQuery and returns the binder.

Both frame references pass to `src/internal/motion-compiler/compileHumanFrameQuery.ts#compileHumanFrameQuery` in the relative request. The resulting timed reader comes from `src/internal/reference-frames/prepareRelativeReferenceFrame.ts#prepareRelativeReferenceFrame`. This compiler service samples both operands at the same second, combines their findings and transforms the target into the base frame.
