# src/primitives/entity/animal/AutoMovieMotionFlock.ts#AutoMovieMotionFlock.plan

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns a group movement declaring steered spacing parameters for a flock, school or swarm; the compiler simulates group steering.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Constructs the literal group record with type steered and props spread into spacing, deriving no positions or neighbour forces.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionFlock.plan: Returns a group movement declaring steered spacing parameters for a flock, school or swarm; the compiler simulates group steering. The public SDK test `packages/motions/src/primitives/entity/animal/AutoMovieMotionFlock.test.ts` ("plan steers a flock toward its goal course") exercises `AutoMovieMotionFlock.plan` directly and asserts that plan steers a flock toward its goal course.
