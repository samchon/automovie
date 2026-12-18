# src/primitives/human/authoring/pose/AutoMovieMotionHumanFrame.ts#AutoMovieMotionHumanFrame.distance

## @evidence ../../../../../../src/primitives/human/authoring/pose/AutoMovieMotionHumanFrame.ts#AutoMovieMotionHumanFrame.distance

The primitive submits a measure name and signed share to `src/internal/motion-compiler/compileHumanFrameQuery.ts#compileHumanFrameQuery`. Its distance service `src/internal/reference-frames/measureHumanReferenceDistance.ts#measureHumanReferenceDistance` selects the entered hand or stature measure or obtains the arm length from `src/internal/motion-compiler/body-measure/measureHumanArm.ts#measureHumanArm`. The service multiplies by the share and returns metres.
