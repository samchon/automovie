# src/models/animals/domestic/AutoMovieArchetypeQuadruped.ts#AutoMovieArchetypeQuadruped.IProducers.mule

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeQuadruped.IProducers.mule` signature dispatches to `AutoMovieArchetypeMule.create`; `quadrupedKinds.test.ts` builds the mule kind through this producer, `recordedFigures.test.ts` checks its tempo record, and `AutoMovieArchetypeMule.test.ts` checks its sex profile and ear plates.

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Declares the mule producer's call signature so the kind table can dispatch to the equid producer for a mule; the interface member carries no implementation.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The mule producer signature only types the call to `AutoMovieArchetypeMule.create` from optional `AutoMovieArchetypeMule.IParams` and a seed to the equine construction result; it has no body or helper, so no calculation is hidden.
