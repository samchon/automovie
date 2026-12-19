# src/primitives/human/authoring/pose/AutoMovieMotionHumanFrame.ts#AutoMovieMotionHumanFrame.wall

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Reads a frame point on a wall's finite face in front of the displayed toe through src/compiler/AutoMovieMotionFrameCompiler.ts#AutoMovieMotionFrameCompiler.compile wall; the Motion compiler resolves the wall, foot and reach.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanFrame.wall dispatches the wall query to AutoMovieMotionFrameCompiler.compile and returns its frame or failure without computing wall geometry.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanFrame.wall declares: Reads a frame point on a wall's finite face in front of the displayed toe through AutoMovieMotionFrameCompiler.compile wall, resolving the wall, foot and reach. The public SDK test packages/motions/src/primitives/human/authoring/pose/AutoMovieMotionHumanFrame.test.ts ("bar intersects its height span at the midpoint or authored height and wall reads the face in front of a toe") calls wall on a surface wall prop for the left side at an authored height and along offset, checks the placed point relative to the displayed left toe, the context floor and the wall face, checks its frame faces into the wall, checks a height beyond the face refuses with reach/height, and checks a missing wall refuses with participant/wall.
