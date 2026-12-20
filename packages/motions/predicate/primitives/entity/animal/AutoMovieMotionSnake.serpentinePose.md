# src/primitives/entity/animal/AutoMovieMotionSnake.ts#AutoMovieMotionSnake.serpentinePose

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns an entity movement that plays the serpenoid wave on named hinges at an authored placement and film span; the compiler poses the links.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Packages the placement course, hinge list, X plane, serpenoid parameters and start/end into literal fields without solving joint angles.

For a model-bound wave the declaration supplies the named length dimension, ordered hinges and wavelength ratio. The compiler measures the stations. The SDK test compares every hinge against an independently supplied wave at five instants.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionSnake.serpentinePose: Returns an entity movement that plays the serpenoid wave on named hinges at an authored placement and film span; the compiler poses the links. The public SDK test `packages/motions/src/primitives/entity/animal/AutoMovieMotionSnake.test.ts` ("the serpentine pose undulates the stock snake archetype on its own hinges") exercises `AutoMovieMotionSnake.serpentinePose` directly and asserts that the serpentine pose undulates the stock snake archetype on its own hinges.
