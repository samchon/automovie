# src/models/core/AutoMovieArchetype.ts#AutoMovieArchetype.prototype.vehicle

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The source function `AutoMovieArchetype.vehicle` returns the vehicle sheet a family's vehicle command describes; the car, bicycle, motorcycle, wheelchair, cart, boat and double scull tests check the sheets their families return through it.

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Delegates the sheet to the compiled model pose's `vehicle`, which measures every value from the drawn dimensions and the compiled affordance frames.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The method only forwards the command to the compiled model pose and returns its admission.
