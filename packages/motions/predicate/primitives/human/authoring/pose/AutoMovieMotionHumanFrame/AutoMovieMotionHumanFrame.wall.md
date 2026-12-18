# src/primitives/human/authoring/pose/AutoMovieMotionHumanFrame.ts#AutoMovieMotionHumanFrame.wall

## @evidence ../../../../../../src/primitives/human/authoring/pose/AutoMovieMotionHumanFrame.ts#AutoMovieMotionHumanFrame.wall

Applying the request to the action resolves the face for this occurrence only. `src/primitives/compiler/AutoMovieMotionFrameCompiler.ts#AutoMovieMotionFrameCompiler.compile` selects the service from a context-free IQuery and returns the binder.

The wall primitive requests an IPlaceResult from `src/internal/motion-compiler/compileHumanFrameQuery.ts#compileHumanFrameQuery`. The service `src/internal/reference-frames/readHumanFrameWall.ts#readHumanFrameWall` resolves the contact face and tests the point selected by height and along offset against its local polygon. It returns the surface frame or the off-face finding.
