# src/primitives/human/authoring/pose/AutoMovieMotionHumanFrame.ts#AutoMovieMotionHumanFrame.prepareDistance

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Prepares a reader of the distance between two target origins at a second via src/compiler/AutoMovieMotionFrameCompiler.ts#AutoMovieMotionFrameCompiler.compile separation for the from and to targets; the Motion compiler evaluates the target motion.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanFrame.prepareDistance returns the separation reader created by AutoMovieMotionFrameCompiler.compile without evaluating target origins or distances itself.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanFrame.prepareDistance declares: Prepares a reader of the distance between two target origins at a second through AutoMovieMotionFrameCompiler.compile separation for the from and to targets. The public SDK test packages/motions/src/primitives/human/authoring/pose/AutoMovieMotionHumanFrame.test.ts ("prepareDistance, prepareLevel, prepareFace and prepareRelative read frames at seconds") prepares a distance between world origins separated by a 3-4-5 vector, checks the reader returns 5 at quarter second, and checks an absent site entity yields an affordance finding.
