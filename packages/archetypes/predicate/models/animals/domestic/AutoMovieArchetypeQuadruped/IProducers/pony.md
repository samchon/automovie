# src/models/animals/domestic/AutoMovieArchetypeQuadruped.ts#AutoMovieArchetypeQuadruped.IProducers.pony

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeQuadruped.IProducers.pony` signature dispatches to `AutoMovieArchetypePony.create`; `quadrupedKinds.test.ts` builds the pony kind through this producer, `equidBones.test.ts` checks its provisional bone laws and refusals, and `domesticAnimalCases.ts` checks its ground contact.

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Declares the pony producer's call signature so the kind table can dispatch to `AutoMovieArchetypePony.create`; the interface member carries no implementation.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The pony producer signature only types the call to `AutoMovieArchetypePony.create` from optional `AutoMovieArchetypePony.IParams` and a seed to the equine construction result; it has no body or helper, so no calculation is hidden.
