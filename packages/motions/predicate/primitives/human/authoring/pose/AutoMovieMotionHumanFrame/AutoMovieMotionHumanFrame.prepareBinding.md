# src/primitives/human/authoring/pose/AutoMovieMotionHumanFrame.ts#AutoMovieMotionHumanFrame.prepareBinding

## @evidence ../../../../../../src/primitives/human/authoring/pose/AutoMovieMotionHumanFrame.ts#AutoMovieMotionHumanFrame.prepareBinding

The reusable bindings request in `src/internal/motion-compiler/compileHumanFrameQuery.ts#compileHumanFrameQuery` needs only the board reference. The compiler reader `src/internal/reference-frames/prepareReferenceBoardBindings.ts#prepareReferenceBoardBindings` compares the stance and binding spans at entry to assign the front foot once. Later reads keep that assignment as both sites move.
