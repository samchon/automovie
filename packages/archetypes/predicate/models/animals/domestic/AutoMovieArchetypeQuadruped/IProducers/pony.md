# src/models/animals/domestic/AutoMovieArchetypeQuadruped.ts#AutoMovieArchetypeQuadruped.IProducers.pony

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Declares the pony producer's call signature so the kind table can dispatch to `AutoMovieArchetypePony.create`; the interface member carries no implementation.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The pony producer signature only types the call to `AutoMovieArchetypePony.create` from optional `AutoMovieArchetypePony.IParams` and a seed to the equine construction result; it has no body or helper, so no calculation is hidden.
