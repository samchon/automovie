# src/models/core/AutoMovieArchetypeFrame.ts#AutoMovieArchetypeFrame.axis

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The source function `AutoMovieArchetypeFrame.axis` reads a frame's rotated unit x, y or z direction; `AutoMovieArchetypeFrame.test.ts` checks all three axes of a quarter-turned frame and those of a facing frame, while model cases read door and grip directions through it.

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Delegates reading the frame's coordinate axis to `AutoMovieGeometryTransform.axis`.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The method only forwards the frame and axis name to the core transform service.
