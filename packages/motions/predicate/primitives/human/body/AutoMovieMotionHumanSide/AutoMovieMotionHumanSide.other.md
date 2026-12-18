# src/primitives/human/body/AutoMovieMotionHumanSide.ts#AutoMovieMotionHumanSide.other

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Returns the opposite anatomical side through src/internal/body-kinematics/oppositeHumanSide.ts#oppositeHumanSide, swapping left and right labels for mirrored outcomes.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanSide.other calls compiler-shared oppositeHumanSide, a two-branch label mapping from its single side parameter with no pose, timing or geometry.
