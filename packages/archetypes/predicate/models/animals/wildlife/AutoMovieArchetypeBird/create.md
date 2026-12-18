# src/models/animals/wildlife/AutoMovieArchetypeBird.ts#AutoMovieArchetypeBird.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The factory `AutoMovieArchetypeBird.create` delegates to `createBird`, which draws the pigeon's length, span and mass with `AutoMovieCoreModelCompiler.draw`, declares the parts, connections, hinges, joints and effectors in `declareBird`, and compiles the declaration with `AutoMovieArchetype.compile`.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The declaration helper `declareBird` only holds cited pigeon measures, own-dimension formulas, shape directives, anchors and joint limits; geometry, placement, mass and checks are computed by the Core model compiler and shared services.
