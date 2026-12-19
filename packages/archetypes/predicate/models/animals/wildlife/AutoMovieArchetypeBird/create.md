# src/models/animals/wildlife/AutoMovieArchetypeBird.ts#AutoMovieArchetypeBird.create

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The source function `AutoMovieArchetypeBird.create` builds the pigeon's body and articulated wings from its drawn length, span and mass; `archetypeFamilies.test.ts` checks its sound default, band extrema and refusals under the shared model laws, and `birdModel.test.ts` checks the refusal of a length, span and mass of nothing together, the wing joint limits, the arm wing on Johnston's humerus and ulna, each hand wing under its arm wing with the wrist turning about the wings' normal, the wing rising on a positive shoulder travel and the hand sweeping back on a positive wrist travel, and the grounded leg-bone entity.

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The factory `AutoMovieArchetypeBird.create` delegates to `createBird`, which draws the pigeon's length, span and mass with `AutoMovieCoreModelCompiler.draw`, declares the parts, connections, hinges, joints and effectors in `declareBird`, and compiles the declaration with `AutoMovieArchetype.compile`.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The declaration helper `declareBird` only holds cited pigeon measures, own-dimension formulas, shape directives, anchors and joint limits; geometry, placement, mass and checks are computed by the Core model compiler and shared services.
