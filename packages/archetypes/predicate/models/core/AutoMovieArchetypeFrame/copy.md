# src/models/core/AutoMovieArchetypeFrame.ts#AutoMovieArchetypeFrame.copy

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The source function `AutoMovieArchetypeFrame.copy` returns an independently owned identical frame; `AutoMovieArchetypeFrame.test.ts` checks deep equality and verifies mutating the copy leaves the source translation and scale unchanged.

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Delegates frame construction and independent record copying to `AutoMovieGeometryTransform.of` in `@automovie/geometry`.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The method only spreads the frame's records into `@automovie/geometry`'s transform constructor; it computes no frame value.
