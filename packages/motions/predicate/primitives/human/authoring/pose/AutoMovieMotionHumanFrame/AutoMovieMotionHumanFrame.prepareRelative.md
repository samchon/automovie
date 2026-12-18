# src/primitives/human/authoring/pose/AutoMovieMotionHumanFrame.ts#AutoMovieMotionHumanFrame.prepareRelative

## @evidence ../../../../../../src/primitives/human/authoring/pose/AutoMovieMotionHumanFrame.ts#AutoMovieMotionHumanFrame.prepareRelative

Both frame references pass to `src/internal/motion-compiler/compileHumanFrameQuery.ts#compileHumanFrameQuery` in the relative request. The resulting timed reader comes from `src/internal/reference-frames/prepareRelativeReferenceFrame.ts#prepareRelativeReferenceFrame`. This compiler service samples both operands at the same second, combines their findings and transforms the target into the base frame.
