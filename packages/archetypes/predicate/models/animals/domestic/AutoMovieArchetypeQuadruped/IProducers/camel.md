# src/models/animals/domestic/AutoMovieArchetypeQuadruped.ts#AutoMovieArchetypeQuadruped.IProducers.camel

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Declares the camel producer's call signature so the kind table can dispatch to `AutoMovieArchetypeCamel.create`; the interface member carries no implementation.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The camel producer signature only types the call to `AutoMovieArchetypeCamel.create` from required `AutoMovieArchetypeCamel.IParams` and an optional seed to the `CreateCohortQuadrupedAffordance` construction result; it has no body or helper, so no calculation is hidden.
