# src/primitives/human/authoring/pose/AutoMovieMotionHumanFrame.ts#AutoMovieMotionHumanFrame.prepareBinding

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Prepares the board sole-frame reader at action-local seconds through src/compiler/AutoMovieMotionFrameCompiler.ts#AutoMovieMotionFrameCompiler.compile bindings for the named board; the Motion compiler prepares the displayed readings.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanFrame.prepareBinding forwards the board prop to the frame compiler's bindings query and returns the compiler reader without computing sole frames.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanFrame.prepareBinding declares: Prepares the board sole-frame reader at action-local seconds through src/compiler/AutoMovieMotionFrameCompiler.ts#AutoMovieMotionFrameCompiler.compile bindings for the named board; the Motion compiler prepares the displayed readings. No valid public SDK feature-promise test currently exercises this function, so its promise and shared-law checks remain open.
