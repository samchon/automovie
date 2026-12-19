# src/primitives/human/authoring/pose/AutoMovieMotionHumanFrame.ts#AutoMovieMotionHumanFrame.prepareDistance

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Prepares a reader of the distance between two target origins at a second via src/compiler/AutoMovieMotionFrameCompiler.ts#AutoMovieMotionFrameCompiler.compile separation for the from and to targets; the Motion compiler evaluates the target motion.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanFrame.prepareDistance returns the separation reader created by AutoMovieMotionFrameCompiler.compile without evaluating target origins or distances itself.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanFrame.prepareDistance declares: Prepares a reader of the distance between two target origins at a second via src/compiler/AutoMovieMotionFrameCompiler.ts#AutoMovieMotionFrameCompiler.compile separation for the from and to targets; the Motion compiler evaluates the target motion. No valid public SDK feature-promise test currently exercises this function, so its promise and shared-law checks remain open.
