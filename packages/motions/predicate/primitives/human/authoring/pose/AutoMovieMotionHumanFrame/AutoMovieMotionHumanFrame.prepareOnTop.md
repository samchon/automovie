# src/primitives/human/authoring/pose/AutoMovieMotionHumanFrame.ts#AutoMovieMotionHumanFrame.prepareOnTop

## @evidence ../../../../../../src/primitives/human/authoring/pose/AutoMovieMotionHumanFrame.ts#AutoMovieMotionHumanFrame.prepareOnTop

The applied plan keeps the surface reference fixed while the point and time remain inputs to the reader. `src/primitives/compiler/AutoMovieMotionFrameCompiler.ts#AutoMovieMotionFrameCompiler.compile` selects the service from a context-free IQuery and returns the binder.

The onTop query in `src/internal/motion-compiler/compileHumanFrameQuery.ts#compileHumanFrameQuery` receives the support and site. Its compiler service `src/internal/reference-frames/prepareHumanOnTop.ts#prepareHumanOnTop` binds the surface and returns a point-and-time reader. It tests level, plane distance and outline or rectangular containment in local coordinates before reporting the boolean result.
