# src/primitives/entity/animal/AutoMovieMotionFlock.ts#AutoMovieMotionFlock.plan

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns a group movement declaring steered spacing parameters for a flock, school or swarm; the compiler simulates group steering.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Constructs the literal group record with type steered and props spread into spacing, deriving no positions or neighbour forces.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The source function `AutoMovieMotionFlock.plan` keeps its promise: Returns a group movement declaring steered spacing parameters for a flock, school or swarm; the compiler simulates group steering. No valid SDK test in the checkout currently exercises this function's own promise; it remains a reported test blocker.
