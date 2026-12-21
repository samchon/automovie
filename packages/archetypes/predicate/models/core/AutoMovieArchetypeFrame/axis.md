# src/models/core/AutoMovieArchetypeFrame.ts#AutoMovieArchetypeFrame.axis

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The source function `AutoMovieArchetypeFrame.axis` reads a frame's rotated unit x, y or z direction; `AutoMovieArchetypeFrame.test.ts` checks all three axes of a quarter-turned frame and the out and along axes of a facing frame.

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Delegates reading the frame's coordinate axis to `AutoMovieGeometryTransform.axis` in `@automovie/geometry`.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The method only forwards the frame and axis name to `@automovie/geometry`'s transform service.
