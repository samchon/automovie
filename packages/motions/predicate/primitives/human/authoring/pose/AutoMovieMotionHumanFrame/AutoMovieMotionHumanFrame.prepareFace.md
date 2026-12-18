# src/primitives/human/authoring/pose/AutoMovieMotionHumanFrame.ts#AutoMovieMotionHumanFrame.prepareFace

## @evidence ../../../../../../src/primitives/human/authoring/pose/AutoMovieMotionHumanFrame.ts#AutoMovieMotionHumanFrame.prepareFace

A prop and site select the face reader through `src/internal/motion-compiler/compileHumanFrameQuery.ts#compileHumanFrameQuery`. The motion compiler binds the material contact on first use in `src/internal/reference-frames/prepareHumanReferenceFace.ts#prepareHumanReferenceFace`. At the requested second it returns a copy of the opening frame and outline, an absent face or a located failure.
