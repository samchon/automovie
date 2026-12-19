# src/primitives/human/authoring/pose/AutoMovieMotionHumanFrame.ts#AutoMovieMotionHumanFrame.wall

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Reads a frame point on a wall's finite face in front of the displayed toe through src/compiler/AutoMovieMotionFrameCompiler.ts#AutoMovieMotionFrameCompiler.compile wall; the Motion compiler resolves the wall, foot and reach.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanFrame.wall dispatches the wall query to AutoMovieMotionFrameCompiler.compile and returns its frame or failure without computing wall geometry.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanFrame.wall declares: Reads a frame point on a wall's finite face in front of the displayed toe through src/compiler/AutoMovieMotionFrameCompiler.ts#AutoMovieMotionFrameCompiler.compile wall; the Motion compiler resolves the wall, foot and reach. No valid public SDK feature-promise test currently exercises this function, so its promise and shared-law checks remain open.
