# src/models/animals/domestic/AutoMovieArchetypeQuadruped.ts#AutoMovieArchetypeQuadruped.IProducers.cat

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeQuadruped.IProducers.cat` signature dispatches to `AutoMovieArchetypeCat.create`; `quadrupedKinds.test.ts` builds the cat kind through this producer and `quadrupedModels.test.ts` checks its nonpositive-mass refusal.

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Declares the cat producer's call signature so the kind table can dispatch to `AutoMovieArchetypeCat.create`; the interface member carries no implementation.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The cat producer signature only types the call to `AutoMovieArchetypeCat.create` from optional `AutoMovieArchetypeCat.IParams` and a seed to the `AutoMovieArchetypeQuadrupedBody.Bone` construction result; it has no body or helper, so no calculation is hidden.
