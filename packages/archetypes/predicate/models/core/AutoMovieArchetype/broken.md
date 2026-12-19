# src/models/core/AutoMovieArchetype.ts#AutoMovieArchetype.prototype.broken

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The source function `AutoMovieArchetype.broken` returns the remainder, fragments and shared motion at a calibrated hit and null below its threshold; `modelReaders.test.ts` checks mass and momentum conservation on the bottle and door, and `AutoMovieArchetype.test.ts` checks the door's below-threshold null and breaking hit.

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Delegates the hit to `AutoMovieCoreCompiledModel.split` through `breakArchetypeModel`, which wraps the compiled remainder and fragments as archetypes.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The `breakArchetypeModel` helper only maps the core split result into archetypes and passes the core velocity fields; no fracture calculation lives in Archetypes.
