# src/primitives/entity/animal/AutoMovieMotionSnake.ts#AutoMovieMotionSnake.serpentinePose

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns an entity movement that plays the serpenoid wave on named hinges at an authored placement and film span; the compiler poses the links.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Packages the placement course, hinge list, X plane, serpenoid parameters and start/end into literal fields without solving joint angles.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The source function `AutoMovieMotionSnake.serpentinePose` keeps its promise: Returns an entity movement that plays the serpenoid wave on named hinges at an authored placement and film span; the compiler poses the links. The SDK test coverage in `packages/motions/src/primitives/entity/animal/AutoMovieMotionSnake.test.ts` (the serpentine pose undulates the stock snake archetype on its own hinges) exercises this function's declared outcome, its options and refusals, and the shared motion bounds of joint limits, clearance, continuity and determinism.
