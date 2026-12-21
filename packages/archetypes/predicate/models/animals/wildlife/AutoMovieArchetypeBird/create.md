# src/models/animals/wildlife/AutoMovieArchetypeBird.ts#AutoMovieArchetypeBird.create

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The factory `AutoMovieArchetypeBird.create` declares the rock pigeon's body, articulated wings and grounded leg-bone entity from its drawn length, span and mass; `archetypeFamilies.test.ts` checks its sound default, band extrema and refusals under the shared model laws, `wildlifeCases.ts` checks wing bone span, hand-wing tuck and raised/swept poses, and `birdModel.test.ts` checks zero-dimension refusals, wing joint limits, Johnston's humerus/ulna and tibiotarsus/tarsometatarsus lengths, hand-wing clearance and wrist normal, positive shoulder/wrist travel and grounded soles.

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The entry `AutoMovieArchetypeBird.create` forwards to `createBird`, which returns an `IAutoMovieModelDeclaration` from `declareBird` with `BIRD_BANDS`, parts, connections, hinges, ball joints, effectors and mass; the model compiler computes all draws, geometry, placement, mass properties and posed frames.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Helpers `createBird` and `declareBird` emit plain declaration nodes and arithmetic expressions over named dimensions only; no local draw, derive, compilation or solver routine remains.
