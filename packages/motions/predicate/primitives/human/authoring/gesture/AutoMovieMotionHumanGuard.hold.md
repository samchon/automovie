# src/primitives/human/authoring/gesture/AutoMovieMotionHumanGuard.ts#AutoMovieMotionHumanGuard.hold

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns one or both arm reach operands holding gloves at the guard; the compiler fits the reach and elbow placement.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Delegates to declareGuardHold, which assembles proportional glove targets and elbow pole targets from authored shares without inverse kinematics.
