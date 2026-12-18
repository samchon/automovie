# src/primitives/human/authoring/pose/AutoMovieMotionHumanFrame.ts#AutoMovieMotionHumanFrame.prepareLevel

## @evidence ../../../../../../src/primitives/human/authoring/pose/AutoMovieMotionHumanFrame.ts#AutoMovieMotionHumanFrame.prepareLevel

Binding supplies the target reader. The orientation test runs only at a requested sample time. `src/primitives/compiler/AutoMovieMotionFrameCompiler.ts#AutoMovieMotionFrameCompiler.compile` selects the service from a context-free IQuery and returns the binder.

The primitive names a target for the level query in `src/internal/motion-compiler/compileHumanFrameQuery.ts#compileHumanFrameQuery`. The compiler service `src/internal/reference-frames/prepareHumanReferenceLevel.ts#prepareHumanReferenceLevel` binds a frame reader and converts the angular refinement to a cosine once. Its timed result compares the rotated up vector with that limit or carries the frame refusal.
