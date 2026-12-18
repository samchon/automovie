# src/primitives/human/body/AutoMovieMotionHumanSide.ts#AutoMovieMotionHumanSide.sign

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Returns the lateral-axis sign of a side through src/internal/body-kinematics/humanSideSign.ts#humanSideSign, 1 for left and -1 for right.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanSide.sign calls compiler-shared humanSideSign, a literal sign mapping from the supplied side with no arithmetic on motion values.
