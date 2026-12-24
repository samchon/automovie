# src/primitives/entity/animal/AutoMovieMotionFlock.ts#AutoMovieMotionFlock.plan

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

A group with `steered` spacing. The compiler steers every member by its neighbours and the goal.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The members, the zones, the speeds, the goal, the obstacles, the interval and the seed are parameters.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

Small and large flocks come nearer to their goal at their own speed, fly round what stands in the way, and are refused without a speed.

- satisfied: true

# src/primitives/entity/animal/AutoMovieMotionFlock.ts#AutoMovieMotionFlock.birds

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

The same group whose goal is a guide's course. The compiler takes the interval from the course.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The guide and the members with their zones are parameters.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

Small and large flocks start at their places, go after their guide on either heading at their own speed, and are refused without one.

- satisfied: true

# src/primitives/entity/animal/AutoMovieMotionFlock.ts#AutoMovieMotionFlock.school

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

The same group between a floor and a ceiling. The compiler keeps the fish between them.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The bottom, the surface and the members with their zones are parameters.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

Small and large schools stay between their bottom and surface at their own speed, and are refused without one.

- satisfied: true

# src/primitives/entity/animal/AutoMovieMotionFlock.ts#AutoMovieMotionFlock.swarm

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

The same group without a zone of alignment. The compiler steers by repulsion and attraction alone.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The members, the two zones, the goal and the noise are parameters.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

Small and large swarms start at their places, keep apart and within their speed, repeat with the same seed and differ with another, and are refused without a speed.

- satisfied: true
