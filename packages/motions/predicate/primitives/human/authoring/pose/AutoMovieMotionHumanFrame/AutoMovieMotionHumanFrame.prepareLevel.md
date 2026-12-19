# src/primitives/human/authoring/pose/AutoMovieMotionHumanFrame.ts#AutoMovieMotionHumanFrame.prepareLevel

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Prepares a reader asking whether a target's +Y points straight up within the film angle refinement through src/compiler/AutoMovieMotionFrameCompiler.ts#AutoMovieMotionFrameCompiler.compile level; the Motion compiler evaluates the target.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanFrame.prepareLevel delegates the target to the frame compiler's level query and returns its boolean reader without testing orientation here.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanFrame.prepareLevel declares: Prepares a reader asking whether a target's +Y points straight up within the film angle refinement through src/compiler/AutoMovieMotionFrameCompiler.ts#AutoMovieMotionFrameCompiler.compile level; the Motion compiler evaluates the target. No valid public SDK feature-promise test currently exercises this function, so its promise and shared-law checks remain open.
