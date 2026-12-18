# src/primitives/human/authoring/reach/AutoMovieMotionHumanReach.ts#AutoMovieMotionHumanReach.overHead

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares a rigid shell or neck loop going over a head, or coming off; the Motion compiler solves the overhead arm, head and prop path.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It calls no helper and only returns the literal `reachOverHead` operation with the supplied props.
