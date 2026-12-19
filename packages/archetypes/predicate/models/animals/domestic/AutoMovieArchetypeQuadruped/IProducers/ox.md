# src/models/animals/domestic/AutoMovieArchetypeQuadruped.ts#AutoMovieArchetypeQuadruped.IProducers.ox

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeQuadruped.IProducers.ox` signature dispatches to `AutoMovieArchetypeOx.create`; `quadrupedKinds.test.ts` builds the ox kind through this producer, `quadrupedModels.test.ts` checks its horns and refusals, and `oxEquipment.test.ts` checks its yoke and pack fit.

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Declares the ox producer's call signature so the kind table can dispatch to `AutoMovieArchetypeOx.create`; the interface member carries no implementation.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The ox producer signature only types the call to `AutoMovieArchetypeOx.create` from required `AutoMovieArchetypeOx.IParams` and an optional seed to the `CreateCohortQuadrupedAffordance` construction result; it has no body or helper, so no calculation is hidden.
