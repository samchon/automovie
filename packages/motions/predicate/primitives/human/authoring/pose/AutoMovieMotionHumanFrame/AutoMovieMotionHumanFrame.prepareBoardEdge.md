# src/primitives/human/authoring/pose/AutoMovieMotionHumanFrame.ts#AutoMovieMotionHumanFrame.prepareBoardEdge

## @evidence ../../../../../../src/primitives/human/authoring/pose/AutoMovieMotionHumanFrame.ts#AutoMovieMotionHumanFrame.prepareBoardEdge

Applying the edge plan prepares the site pair for later time and snow queries. `src/primitives/compiler/AutoMovieMotionFrameCompiler.ts#AutoMovieMotionFrameCompiler.compile` selects the service from a context-free IQuery and returns the binder.

The primitive identifies a board and a candidate edge for `src/internal/motion-compiler/compileHumanFrameQuery.ts#compileHumanFrameQuery`. The boardEdge service `src/internal/reference-frames/prepareReferenceBoardEdge.ts#prepareReferenceBoardEdge` pairs that edge with its opposite. Its reader samples both at the query time, then tests which is lower and whether it meets the snow tolerance.
