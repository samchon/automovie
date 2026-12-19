# src/primitives/entity/prop/AutoMovieMotionProp.ts#AutoMovieMotionProp.goals

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns the flight movement with an added crossing watch over the named ball and goal mouth; the compiler reports whether it enters.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Appends a literal crossing watch record for the authored ball and goal, performing no goal-line test.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionProp.goals: Returns the flight movement with an added crossing watch over the named ball and goal mouth; the compiler reports whether it enters. The public SDK test `packages/motions/src/primitives/entity/prop/AutoMovieMotionProp.test.ts` ("goals watches the thrown ball through a fixed goal") exercises `AutoMovieMotionProp.goals` directly and asserts that goals watches the thrown ball through a fixed goal.
