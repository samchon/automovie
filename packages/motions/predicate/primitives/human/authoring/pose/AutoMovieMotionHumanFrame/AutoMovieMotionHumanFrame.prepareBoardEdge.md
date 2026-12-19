# src/primitives/human/authoring/pose/AutoMovieMotionHumanFrame.ts#AutoMovieMotionHumanFrame.prepareBoardEdge

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Prepares the test of whether the chosen board edge is lower and within 2 cm of the snow through src/compiler/AutoMovieMotionFrameCompiler.ts#AutoMovieMotionFrameCompiler.compile boardEdge; the Motion compiler evaluates the edge.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanFrame.prepareBoardEdge passes the board and edge props to AutoMovieMotionFrameCompiler.compile boardEdge and returns its query reader unchanged.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanFrame.prepareBoardEdge declares: Prepares the test of whether the chosen board edge is lower and within 2 cm of the snow through AutoMovieMotionFrameCompiler.compile boardEdge. The public SDK test packages/motions/src/primitives/human/authoring/pose/AutoMovieMotionHumanFrame.test.ts ("prepareBoardEdge bites only through the lower edge near the snow") prepares edge tests on a rotated board with left and right edge sockets, checks the lower right edge returns true at snow heights 0 and 0.019 and false at 0.021, checks the higher left edge returns false at 0.125, and checks a prop without the chosen edge returns false.
