# src/primitives/human/authoring/pose/AutoMovieMotionHumanFrame.ts#AutoMovieMotionHumanFrame.bar

## @evidence ../../../../../../src/primitives/human/authoring/pose/AutoMovieMotionHumanFrame.ts#AutoMovieMotionHumanFrame.bar

The primitive binds the declared contact height to the entered scene for immediate placement. `src/primitives/compiler/AutoMovieMotionFrameCompiler.ts#AutoMovieMotionFrameCompiler.compile` selects the service from a context-free IQuery and returns the binder.

The bar request delivers target, time and height to `src/internal/motion-compiler/compileHumanFrameQuery.ts#compileHumanFrameQuery`. Its placement service `src/internal/reference-frames/readHumanFrameBar.ts#readHumanFrameBar` obtains the moving bar axis and its vertical range, checks the requested height and orients the contact frame. The primitive forwards the IPlaceResult.
