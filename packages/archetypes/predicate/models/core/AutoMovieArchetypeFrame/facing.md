# src/models/core/AutoMovieArchetypeFrame.ts#AutoMovieArchetypeFrame.facing

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The source function `AutoMovieArchetypeFrame.facing` builds a unit-scale contact frame at a point with +Y along the normalized out direction and +X along a perpendicular line, and refuses a zero direction; `AutoMovieArchetypeFrame.test.ts` checks the axes, origin and zero-direction throw.

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Delegates the contact frame from normal and along directions to `AutoMovieGeometryTransform.facing` in `@automovie/geometry`.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The method only forwards the origin, out direction and optional along direction to `@automovie/geometry`'s transform service.
