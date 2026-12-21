# src/models/core/AutoMovieArchetypeFrame.ts#AutoMovieArchetypeFrame.move

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The source function `AutoMovieArchetypeFrame.move` applies a rigid motion to a frame while copying its existing scale; `AutoMovieArchetypeFrame.test.ts` checks both a translated motion and a quarter-turn rotation with the child's scale preserved.

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Composes the rigid motion with the frame through `AutoMovieGeometryTransform.of` and `AutoMovieGeometryTransform.compose` in `@automovie/geometry`.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The method only forwards the motion and frame to `@automovie/geometry`'s transform services; it computes no translation or rotation.
