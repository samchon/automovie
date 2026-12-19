# src/models/animals/domestic/AutoMovieArchetypeQuadruped.ts#AutoMovieArchetypeQuadruped.IProducers.camel

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeQuadruped.IProducers.camel` signature dispatches to `AutoMovieArchetypeCamel.create`; `quadrupedKinds.test.ts` builds the camel kind through this producer, `quadrupedModels.test.ts` checks its cohort and mass refusal, and `domesticAnimalCases.ts` checks the hump placement.

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Declares the camel producer's call signature so the kind table can dispatch to `AutoMovieArchetypeCamel.create`; the interface member carries no implementation.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The camel producer signature only types the call to `AutoMovieArchetypeCamel.create` from required `AutoMovieArchetypeCamel.IParams` and an optional seed to the `CreateCohortQuadrupedAffordance` construction result; it has no body or helper, so no calculation is hidden.
