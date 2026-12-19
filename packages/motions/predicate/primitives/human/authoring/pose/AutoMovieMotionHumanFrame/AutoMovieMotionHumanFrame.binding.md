# src/primitives/human/authoring/pose/AutoMovieMotionHumanFrame.ts#AutoMovieMotionHumanFrame.binding

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Reads a board's displayed sole frames at an action second through src/compiler/AutoMovieMotionFrameCompiler.ts#AutoMovieMotionFrameCompiler.compile binding; the Motion compiler samples the prepared film.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanFrame.binding delegates the binding query to the frame compiler entry and computes no sole frame itself.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanFrame.binding declares: Reads a board's displayed sole frames at an action second through src/compiler/AutoMovieMotionFrameCompiler.ts#AutoMovieMotionFrameCompiler.compile binding; the Motion compiler samples the prepared film. No valid public SDK feature-promise test currently exercises this function, so its promise and shared-law checks remain open.
