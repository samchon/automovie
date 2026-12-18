# src/models/animals/wildlife/AutoMovieArchetypeInsect.ts#AutoMovieArchetypeInsect.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The factory `AutoMovieArchetypeInsect.create` delegates to `createInsect`, which draws the bee's length and mass with `AutoMovieCoreModelCompiler.draw`, declares the body, wings, leg bars, hinges and limits in `declareInsect`, and compiles the declaration with `AutoMovieArchetype.compile`.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The declaration helper `declareInsect` only holds cited outline data, own-dimension shares, shape directives, anchors and joint limits; geometry, placement, mass and checks are computed by the Core model compiler and shared services.
