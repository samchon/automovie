# src/primitives/human/authoring/pose/AutoMovieMotionHumanFrame.ts#AutoMovieMotionHumanFrame.prepareOnTop

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Prepares the test whether a world point lies on a prop's named top at an action second via src/compiler/AutoMovieMotionFrameCompiler.ts#AutoMovieMotionFrameCompiler.compile onTop; the Motion compiler evaluates the surface.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanFrame.prepareOnTop passes the prop and surface to AutoMovieMotionFrameCompiler.compile onTop and returns the resulting query reader.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanFrame.prepareOnTop declares: Prepares the test whether a world point lies on a prop's named top at an action second through AutoMovieMotionFrameCompiler.compile onTop. The public SDK test packages/motions/src/primitives/human/authoring/pose/AutoMovieMotionHumanFrame.test.ts ("prepareOnTop tests points on a prop's named top surface and rejects points off it") prepares the test for a deck prop with a named top surface, checks points within its footprint at the top height return true, checks points beyond the footprint edge or below the top return false, and checks an absent prop returns false.
