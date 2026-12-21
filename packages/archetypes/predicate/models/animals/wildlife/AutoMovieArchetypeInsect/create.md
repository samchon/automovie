# src/models/animals/wildlife/AutoMovieArchetypeInsect.ts#AutoMovieArchetypeInsect.create

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The factory `AutoMovieArchetypeInsect.create` declares the worker honey bee's body, legs, antennae and articulated wings from its drawn length and mass; `archetypeFamilies.test.ts` checks its sound default, band extremes and refusals under the shared model laws, `wildlifeCases.ts` checks wing root alignment and 90-degree folded wings, and `animalAndAircraftModels.test.ts` checks wing stroke limits (-45 to 90 degrees) and dimensions.

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The entry `AutoMovieArchetypeInsect.create` forwards to `createInsect`, which returns an `IAutoMovieModelDeclaration` from `declareInsect` with `INSECT_BANDS`, parts, connections, wing hinges and mass; the model compiler computes all draws, geometry, placement, mass properties and posed frames.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Helpers `createInsect` and `declareInsect` emit plain declaration nodes and arithmetic expressions over named dimensions only; no local draw, derive, compilation or solver routine remains.
