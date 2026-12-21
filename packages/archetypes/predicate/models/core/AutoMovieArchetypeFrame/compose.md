# src/models/core/AutoMovieArchetypeFrame.ts#AutoMovieArchetypeFrame.compose

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The source function `AutoMovieArchetypeFrame.compose` expresses a child frame in its parent's rotated and translated space while keeping the child's scale; `AutoMovieArchetypeFrame.test.ts` checks the composed origin and preserved scale of the child.

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Delegates parent-child frame composition to `AutoMovieGeometryTransform.compose` in `@automovie/geometry`.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The method only forwards the two frames to `@automovie/geometry`'s transform service.
