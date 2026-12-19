# src/primitives/human/authoring/pose/AutoMovieMotionHumanFrame.ts#AutoMovieMotionHumanFrame.prepareRelative

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Prepares a reader for a target frame expressed in another target's frame via src/compiler/AutoMovieMotionFrameCompiler.ts#AutoMovieMotionFrameCompiler.compile relative; the Motion compiler resolves both moving frames.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanFrame.prepareRelative forwards target and in to the frame compiler's relative query and returns its reader without frame arithmetic.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanFrame.prepareRelative declares: Prepares a reader for a target frame expressed in another target's frame via src/compiler/AutoMovieMotionFrameCompiler.ts#AutoMovieMotionFrameCompiler.compile relative; the Motion compiler resolves both moving frames. No valid public SDK feature-promise test currently exercises this function, so its promise and shared-law checks remain open.
