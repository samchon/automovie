# src/primitives/human/authoring/pose/AutoMovieMotionHumanFrame.ts#AutoMovieMotionHumanFrame.doorway

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Reads near and far sill frames of an obstacle opening through src/compiler/AutoMovieMotionFrameCompiler.ts#AutoMovieMotionFrameCompiler.compile doorway; the Motion compiler supplies the sill frames or refusal.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanFrame.doorway forwards the obstacle and opening props to the frame compiler's doorway query without constructing frames locally.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanFrame.doorway declares: Reads near and far sill frames of an obstacle opening through src/compiler/AutoMovieMotionFrameCompiler.ts#AutoMovieMotionFrameCompiler.compile doorway; the Motion compiler supplies the sill frames or refusal. No valid public SDK feature-promise test currently exercises this function, so its promise and shared-law checks remain open.
