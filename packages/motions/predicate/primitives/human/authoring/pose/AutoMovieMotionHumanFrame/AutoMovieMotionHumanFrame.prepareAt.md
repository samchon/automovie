# src/primitives/human/authoring/pose/AutoMovieMotionHumanFrame.ts#AutoMovieMotionHumanFrame.prepareAt

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Prepares a frame target's world frame reader at an action second by dispatching src/compiler/AutoMovieMotionFrameCompiler.ts#AutoMovieMotionFrameCompiler.compile at with the target and delay; the Motion compiler samples the frame.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanFrame.prepareAt returns only the reader produced by AutoMovieMotionFrameCompiler.compile for the at query; evaluations occur in the compiler service, not in this primitive.
