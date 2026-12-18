# src/primitives/human/authoring/pose/AutoMovieMotionHumanFrame.ts#AutoMovieMotionHumanFrame.prepareHit

## @evidence ../../../../../../src/primitives/human/authoring/pose/AutoMovieMotionHumanFrame.ts#AutoMovieMotionHumanFrame.prepareHit

The compiled cast receives a body on binding and a ray only when the caller samples it. `src/primitives/compiler/AutoMovieMotionFrameCompiler.ts#AutoMovieMotionFrameCompiler.compile` selects the service from a context-free IQuery and returns the binder.

This primitive binds the body reference, link selection, range and delay through the hit request of `src/internal/motion-compiler/compileHumanFrameQuery.ts#compileHumanFrameQuery`. The motion service `src/internal/reference-frames/prepareHumanReferenceBodyHit.ts#prepareHumanReferenceBodyHit` prepares the cast and leaves origin, direction and time to each read. It rejects an invalid ray or a miss and constructs the hit frame from the surface normal and tangent.
