# src/models/animals/domestic/AutoMovieArchetypeQuadruped.ts#AutoMovieArchetypeQuadruped.IProducers.dog

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeQuadruped.IProducers.dog` signature dispatches to `AutoMovieArchetypeDog.create`; `quadrupedKinds.test.ts` builds the dog kind through this producer, `quadrupedModels.test.ts` checks its cells, tempo and refusals, and `domesticAnimalCases.ts` checks its collar lead.

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Declares the dog producer's call signature so the kind table can dispatch to `AutoMovieArchetypeDog.create`; the interface member carries no implementation.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The dog producer signature only types the call to `AutoMovieArchetypeDog.create` from required `AutoMovieArchetypeDog.IParams` and an optional seed to the `AutoMovieArchetypeDog.Affordance` construction result; it has no body or helper, so no calculation is hidden.
