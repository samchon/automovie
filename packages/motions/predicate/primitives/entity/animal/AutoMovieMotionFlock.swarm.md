# src/primitives/entity/animal/AutoMovieMotionFlock.ts#AutoMovieMotionFlock.swarm

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns a steered group plan without an alignment zone for a swarm; the compiler simulates attraction, repulsion and heading noise.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Passes the swarm props directly to plan, adding or deriving no spatial or behavioural value.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionFlock.swarm: Returns a steered group plan without an alignment zone for a swarm; the compiler simulates attraction, repulsion and heading noise. The public SDK test `packages/motions/src/primitives/entity/animal/AutoMovieMotionFlock.test.ts` ("the swarm starts each bee where it was placed, within its speed, apart and repeatable") exercises `AutoMovieMotionFlock.swarm` directly and asserts that the swarm starts each bee where it was placed, within its speed, apart and repeatable.
