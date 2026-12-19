# src/primitives/entity/animal/AutoMovieMotionFlock.ts#AutoMovieMotionFlock.swarm

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns a steered group plan without an alignment zone for a swarm; the compiler simulates attraction, repulsion and heading noise.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Passes the swarm props directly to plan, adding or deriving no spatial or behavioural value.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The source function `AutoMovieMotionFlock.swarm` keeps its promise: Returns a steered group plan without an alignment zone for a swarm; the compiler simulates attraction, repulsion and heading noise. The SDK test coverage in `packages/motions/src/primitives/entity/animal/AutoMovieMotionFlock.test.ts` (AutoMovieMotionFlock.test) exercises this function's declared outcome, its options and refusals, and the shared motion bounds of joint limits, clearance, continuity and determinism.
