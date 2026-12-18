# src/models/core/AutoMovieArchetype.ts#AutoMovieArchetype.prototype.jointResistance

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Delegates the rest inertia and friction torque at a pull site to `AutoMovieCoreCompiledModel.jointResistance`.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The method only forwards the id and pull to the core compiled model service; no resistance computation is hidden here.
