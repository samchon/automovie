# src/primitives/human/authoring/pose/AutoMovieMotionHumanFrame.ts#AutoMovieMotionHumanFrame.prepareSample

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Prepares a reader of a target's frame with velocity, angular velocity and acceleration through src/compiler/AutoMovieMotionFrameCompiler.ts#AutoMovieMotionFrameCompiler.compile sample for the target and delay; the Motion compiler samples the derivatives.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanFrame.prepareSample returns the sample reader produced by AutoMovieMotionFrameCompiler.compile; no derivative or frame value is computed in the primitive.
