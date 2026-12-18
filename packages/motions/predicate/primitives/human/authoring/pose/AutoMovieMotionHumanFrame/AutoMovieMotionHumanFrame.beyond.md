# src/primitives/human/authoring/pose/AutoMovieMotionHumanFrame.ts#AutoMovieMotionHumanFrame.beyond

## @evidence ../../../../../../src/primitives/human/authoring/pose/AutoMovieMotionHumanFrame.ts#AutoMovieMotionHumanFrame.beyond

The primitive binds the obstacle request to the entered body and scene before returning the placement. `src/primitives/compiler/AutoMovieMotionFrameCompiler.ts#AutoMovieMotionFrameCompiler.compile` selects the service from a context-free IQuery and returns the binder.

The beyond operand of `src/internal/motion-compiler/compileHumanFrameQuery.ts#compileHumanFrameQuery` describes the obstacle, optional landing and clearance. The compiler service `src/internal/reference-frames/readHumanFrameBeyond.ts#readHumanFrameBeyond` projects obstacle bounds in the entry heading or reads both decks and checks a foot-sized landing lane. It supplies the resulting place or refusal.
