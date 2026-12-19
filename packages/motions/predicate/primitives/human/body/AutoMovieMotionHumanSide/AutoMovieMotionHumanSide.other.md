# src/primitives/human/body/AutoMovieMotionHumanSide.ts#AutoMovieMotionHumanSide.other

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Returns the opposite anatomical side through src/internal/body-kinematics/oppositeHumanSide.ts#oppositeHumanSide, swapping left and right labels for mirrored outcomes.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanSide.other calls compiler-shared oppositeHumanSide, a two-branch label mapping from its single side parameter with no pose, timing or geometry.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanSide.other declares: Returns the opposite anatomical side through src/internal/body-kinematics/oppositeHumanSide.ts#oppositeHumanSide, swapping left and right labels for mirrored outcomes. The public SDK test packages/motions/src/primitives/human/body/AutoMovieMotionHumanSide.test.ts ("other swaps a side with its opposite and is an involution") calls other on both sides, checks left maps to right and right maps to left, and checks applying other twice returns the original side.
