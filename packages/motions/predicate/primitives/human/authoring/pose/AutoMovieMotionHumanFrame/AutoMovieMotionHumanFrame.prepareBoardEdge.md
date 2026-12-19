# src/primitives/human/authoring/pose/AutoMovieMotionHumanFrame.ts#AutoMovieMotionHumanFrame.prepareBoardEdge

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Prepares the test of whether the chosen board edge is lower and within 2 cm of the snow through src/compiler/AutoMovieMotionFrameCompiler.ts#AutoMovieMotionFrameCompiler.compile boardEdge; the Motion compiler evaluates the edge.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanFrame.prepareBoardEdge passes the board and edge props to AutoMovieMotionFrameCompiler.compile boardEdge and returns its query reader unchanged.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanFrame.prepareBoardEdge declares: Prepares the test of whether the chosen board edge is lower and within 2 cm of the snow through src/compiler/AutoMovieMotionFrameCompiler.ts#AutoMovieMotionFrameCompiler.compile boardEdge; the Motion compiler evaluates the edge. No valid public SDK feature-promise test currently exercises this function, so its promise and shared-law checks remain open.
