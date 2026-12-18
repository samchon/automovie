# src/models/animals/domestic/AutoMovieArchetypeQuadruped.ts#AutoMovieArchetypeQuadruped.IProducers.donkey

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Declares the donkey producer's call signature so the kind table can dispatch to the equid producer for a donkey; the interface member carries no implementation.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The donkey producer signature only types the call to `AutoMovieArchetypeDonkey.create` from optional `AutoMovieArchetypeEquine.IParams` and a seed to the equine construction result; it has no body or helper, so no calculation is hidden.
