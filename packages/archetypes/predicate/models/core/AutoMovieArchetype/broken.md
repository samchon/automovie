# src/models/core/AutoMovieArchetype.ts#AutoMovieArchetype.prototype.broken

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Delegates the hit to `AutoMovieCoreCompiledModel.split` through `breakArchetypeModel`, which wraps the compiled remainder and fragments as archetypes.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The `breakArchetypeModel` helper only maps the core split result into archetypes and passes the core velocity fields; no fracture calculation lives in Archetypes.
