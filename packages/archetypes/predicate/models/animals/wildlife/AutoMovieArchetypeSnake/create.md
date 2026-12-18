# src/models/animals/wildlife/AutoMovieArchetypeSnake.ts#AutoMovieArchetypeSnake.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The factory `AutoMovieArchetypeSnake.create` delegates to `createSnake`, which draws the snake's length with `AutoMovieCoreModelCompiler.draw`, declares the link bars, joints, hinges, limits and tissue density in `declareSnake`, and compiles the declaration with `AutoMovieArchetype.compile`.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The declaration helper `declareSnake` only holds cited outline data, own-dimension radius shares, shape directives, anchors and joint limits; geometry, placement, mass and checks are computed by the Core model compiler and shared services.
