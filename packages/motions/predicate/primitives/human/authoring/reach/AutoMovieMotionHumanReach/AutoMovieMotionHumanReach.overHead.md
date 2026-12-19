# src/primitives/human/authoring/reach/AutoMovieMotionHumanReach.ts#AutoMovieMotionHumanReach.overHead

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares a rigid shell or neck loop going over a head, or coming off; the Motion compiler solves the overhead arm, head and prop path.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It calls no helper and only returns the literal `reachOverHead` operation with the supplied props.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanReach.overHead: Motion primitive. It declares a rigid shell or neck loop going over a head, or coming off; the Motion compiler solves the overhead arm, head and prop path. The public SDK test `packages/motions/src/primitives/human/authoring/reach/AutoMovieMotionHumanReach.test.ts` ("reach overHead keeps the prop, destination and instants") exercises `AutoMovieMotionHumanReach.overHead` directly and asserts that reach overHead keeps the prop, destination and instants.
