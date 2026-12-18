# src/primitives/human/authoring/pose/AutoMovieMotionHumanFrame.ts#AutoMovieMotionHumanFrame.prepareHit

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Prepares a reader where a ray first meets a body's skin through src/compiler/AutoMovieMotionFrameCompiler.ts#AutoMovieMotionFrameCompiler.compile hit for the performer, length, links and delay; the Motion compiler certifies the hit frame.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanFrame.prepareHit returns the hit-service reader from AutoMovieMotionFrameCompiler.compile; the ray intersection and outward normal are evaluated only in the compiler.
