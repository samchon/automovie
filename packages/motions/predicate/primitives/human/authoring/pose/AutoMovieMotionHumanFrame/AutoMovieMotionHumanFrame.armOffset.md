# src/primitives/human/authoring/pose/AutoMovieMotionHumanFrame.ts#AutoMovieMotionHumanFrame.armOffset

## @evidence ../../../../../../src/primitives/human/authoring/pose/AutoMovieMotionHumanFrame.ts#AutoMovieMotionHumanFrame.armOffset

Arm dimensions enter when the primitive applies the offset plan to the action, after selecting the side and share. `src/primitives/compiler/AutoMovieMotionFrameCompiler.ts#AutoMovieMotionFrameCompiler.compile` selects the service from a context-free IQuery and returns the binder.

The side, landmark shares and optional radius accompany the armOffset query to `src/internal/motion-compiler/compileHumanFrameQuery.ts#compileHumanFrameQuery`. In the compiler, `src/internal/reference-frames/scaleHumanReferenceArmOffset.ts#scaleHumanReferenceArmOffset` reads arm length through `src/internal/reference-frames/measureHumanReferenceDistance.ts#measureHumanReferenceDistance`, scales the landmark, adds lateral clearance and orients X for the chosen side. The primitive returns that vector.
