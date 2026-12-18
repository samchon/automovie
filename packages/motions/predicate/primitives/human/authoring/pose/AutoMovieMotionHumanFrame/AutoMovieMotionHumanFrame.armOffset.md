# src/primitives/human/authoring/pose/AutoMovieMotionHumanFrame.ts#AutoMovieMotionHumanFrame.armOffset

## @evidence ../../../../../../src/primitives/human/authoring/pose/AutoMovieMotionHumanFrame.ts#AutoMovieMotionHumanFrame.armOffset

The side, landmark shares and optional radius accompany the armOffset query to `src/internal/motion-compiler/compileHumanFrameQuery.ts#compileHumanFrameQuery`. In the compiler, `src/internal/reference-frames/scaleHumanReferenceArmOffset.ts#scaleHumanReferenceArmOffset` reads arm length through `src/internal/reference-frames/measureHumanReferenceDistance.ts#measureHumanReferenceDistance`, scales the landmark, adds lateral clearance and orients X for the chosen side. The primitive returns that vector.
