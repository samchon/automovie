# src/primitives/human/authoring/pose/AutoMovieMotionHumanFrame.ts#AutoMovieMotionHumanFrame.prepareFace

## @evidence ../../../../../../src/primitives/human/authoring/pose/AutoMovieMotionHumanFrame.ts#AutoMovieMotionHumanFrame.prepareFace

The compiled prop and site names bind per occurrence. Contact sampling remains live. `src/primitives/compiler/AutoMovieMotionFrameCompiler.ts#AutoMovieMotionFrameCompiler.compile` selects the service from a context-free IQuery and returns the binder.

A prop and site select the face reader through `src/internal/motion-compiler/compileHumanFrameQuery.ts#compileHumanFrameQuery`. The motion compiler binds the material contact on first use in `src/internal/reference-frames/prepareHumanReferenceFace.ts#prepareHumanReferenceFace`. At the requested second it returns a copy of the opening frame and outline, an absent face or a located failure.
