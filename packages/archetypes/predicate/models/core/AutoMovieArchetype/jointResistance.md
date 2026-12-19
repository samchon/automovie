# src/models/core/AutoMovieArchetype.ts#AutoMovieArchetype.prototype.jointResistance

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The source function `AutoMovieArchetype.jointResistance` returns carried inertia and breakaway friction torque at a stated pull site and refuses an invalid joint; `AutoMovieArchetype.test.ts` reads the door hinge resistance at its pull, and `openingModels.test.ts` checks its growth with mass and its refusal on a sliding door.

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Delegates the rest inertia and friction torque at a pull site to `AutoMovieCoreCompiledModel.jointResistance`.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The method only forwards the id and pull to the core compiled model service; no resistance computation is hidden here.
