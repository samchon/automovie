# src/models/animals/domestic/AutoMovieArchetypeQuadruped.ts#AutoMovieArchetypeQuadruped.IProducers.horse

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeQuadruped.IProducers.horse` signature dispatches to `AutoMovieArchetypeHorse.create`; `quadrupedKinds.test.ts` builds the horse kind through this producer, `equineTack.test.ts` and `tackCases.ts` check its tack contacts, and `recordedFigures.test.ts` checks its tempo record.

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Declares the horse producer's call signature so the kind table can dispatch to `AutoMovieArchetypeHorse.create`; the interface member carries no implementation.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The horse producer signature only types the call to `AutoMovieArchetypeHorse.create` from optional `AutoMovieArchetypeHorse.IParams` and a seed to the equine construction result; it has no body or helper, so no calculation is hidden.
