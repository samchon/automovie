# src/models/animals/aquatic/AutoMovieArchetypeFish.ts#AutoMovieArchetypeFish.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The factory `AutoMovieArchetypeFish.create` delegates to `createFish`, which draws the free dimensions with `AutoMovieCoreModelCompiler.draw`, declares the straight chain of parts, connections, hinges and fins in `declareFish`, derives the mass from the cited FishBase length-weight law through `AutoMovieCoreModelCompiler.derive`, and compiles the declaration with `AutoMovieArchetype.compile`.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The declaration helper `declareFish` only holds cited outline data, own-dimension profile values, shape directives, anchors and joint limits; the loft shapes, placement, mass and checks are computed by the Core model compiler services.
