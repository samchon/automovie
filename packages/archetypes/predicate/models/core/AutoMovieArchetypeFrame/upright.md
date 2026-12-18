# src/models/core/AutoMovieArchetypeFrame.ts#AutoMovieArchetypeFrame.upright

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Builds an unrotated frame through `AutoMovieCoreTransform.of` with the identity rotation from `AutoMovieCoreTransform.identity`.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The method only copies the point and reads the core identity rotation; no orientation is calculated in Archetypes.
