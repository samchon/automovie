# src/primitives/human/authoring/pose/AutoMovieMotionHumanFrame.ts#AutoMovieMotionHumanFrame.prepareOnTop

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Prepares the test whether a world point lies on a prop's named top at an action second via src/compiler/AutoMovieMotionFrameCompiler.ts#AutoMovieMotionFrameCompiler.compile onTop; the Motion compiler evaluates the surface.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanFrame.prepareOnTop passes the prop and surface to AutoMovieMotionFrameCompiler.compile onTop and returns the resulting query reader.
