# src/primitives/human/authoring/pose/AutoMovieMotionHumanFrame.ts#AutoMovieMotionHumanFrame.prepareOnTop

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Prepares the test whether a world point lies on a prop's named top at an action second via src/compiler/AutoMovieMotionFrameCompiler.ts#AutoMovieMotionFrameCompiler.compile onTop; the Motion compiler evaluates the surface.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanFrame.prepareOnTop passes the prop and surface to AutoMovieMotionFrameCompiler.compile onTop and returns the resulting query reader.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanFrame.prepareOnTop declares: Prepares the test whether a world point lies on a prop's named top at an action second via src/compiler/AutoMovieMotionFrameCompiler.ts#AutoMovieMotionFrameCompiler.compile onTop; the Motion compiler evaluates the surface. No valid public SDK feature-promise test currently exercises this function, so its promise and shared-law checks remain open.
