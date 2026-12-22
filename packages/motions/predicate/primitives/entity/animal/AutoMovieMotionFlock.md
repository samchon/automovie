# src/primitives/entity/animal/AutoMovieMotionFlock.ts#AutoMovieMotionFlock.plan

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

A group with `steered` spacing. The compiler steers every member by its neighbours and the goal.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The members, the zones, the speeds, the goal, the obstacles, the interval and the seed are parameters.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The test beside the file asks that a flock is steered toward its goal course.

# src/primitives/entity/animal/AutoMovieMotionFlock.ts#AutoMovieMotionFlock.birds

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

The same group whose goal is a guide's course. The compiler takes the interval from the course.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The guide and the members with their zones are parameters.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The test beside the file asks for one body for each authored bird behind a guide's course.

# src/primitives/entity/animal/AutoMovieMotionFlock.ts#AutoMovieMotionFlock.school

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

The same group between a floor and a ceiling. The compiler keeps the fish between them.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The bottom, the surface and the members with their zones are parameters.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The test beside the file asks that every fish stays between its floor and its ceiling.

# src/primitives/entity/animal/AutoMovieMotionFlock.ts#AutoMovieMotionFlock.swarm

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

The same group without a zone of alignment. The compiler steers by repulsion and attraction alone.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The members, the two zones, the goal and the noise are parameters.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The tests beside the file ask that each bee starts where it was placed, keeps within its speed and apart from the others, and moves alike in every take of one seed, and that stock bees ride the members' frames.
