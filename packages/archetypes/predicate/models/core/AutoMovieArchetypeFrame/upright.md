# src/models/core/AutoMovieArchetypeFrame.ts#AutoMovieArchetypeFrame.upright

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The source function `AutoMovieArchetypeFrame.upright` returns a unit-scale unrotated frame at the supplied point; `AutoMovieArchetypeFrame.test.ts` checks its translation, identity rotation and unit scale.

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Builds an unrotated frame through `AutoMovieGeometryTransform.of` with the identity rotation from `AutoMovieGeometryTransform.identity` in `@automovie/geometry`.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The method only copies the point and reads `@automovie/geometry`'s identity rotation; no orientation is calculated in Archetypes.
