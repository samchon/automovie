# src/models/animals/domestic/AutoMovieArchetypeQuadruped.ts#AutoMovieArchetypeQuadruped.IProducers.ox

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Declares the ox producer's call signature so the kind table can dispatch to `AutoMovieArchetypeOx.create`; the interface member carries no implementation.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The ox producer signature only types the call to `AutoMovieArchetypeOx.create` from required `AutoMovieArchetypeOx.IParams` and an optional seed to the `CreateCohortQuadrupedAffordance` construction result; it has no body or helper, so no calculation is hidden.
