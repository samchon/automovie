# src/models/animals/domestic/AutoMovieArchetypeQuadruped.ts#AutoMovieArchetypeQuadruped.IProducers.deer

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeQuadruped.IProducers.deer` signature dispatches to `AutoMovieArchetypeDeer.create`; `quadrupedKinds.test.ts` builds the deer kind through this producer and `quadrupedModels.test.ts` and `domesticAnimalCases.ts` check its symmetric antlers and antler refusal cases.

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Declares the deer producer's call signature so the kind table can dispatch to `AutoMovieArchetypeDeer.create`; the interface member carries no implementation.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The deer producer signature only types the call to `AutoMovieArchetypeDeer.create` from optional `AutoMovieArchetypeDeer.IParams` and a seed to the `CreateCohortQuadrupedAffordance` construction result; it has no body or helper, so no calculation is hidden.
