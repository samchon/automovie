# src/primitives/human/authoring/pose/AutoMovieMotionHumanFrame.ts#AutoMovieMotionHumanFrame.prepareLevel

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Prepares a reader asking whether a target's +Y points straight up within the film angle refinement through src/compiler/AutoMovieMotionFrameCompiler.ts#AutoMovieMotionFrameCompiler.compile level; the Motion compiler evaluates the target.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanFrame.prepareLevel delegates the target to the frame compiler's level query and returns its boolean reader without testing orientation here.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanFrame.prepareLevel declares: Prepares a reader asking whether a target's +Y points straight up within the film angle refinement through AutoMovieMotionFrameCompiler.compile level. The public SDK test packages/motions/src/primitives/human/authoring/pose/AutoMovieMotionHumanFrame.test.ts ("prepareDistance, prepareLevel, prepareFace and prepareRelative read frames at seconds") prepares level tests for a world frame tilted slightly and one tilted beyond twice REFINEMENT_ANGLE, and checks the reader returns true inside the tolerance and false beyond it.
