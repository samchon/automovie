# src/models/core/AutoMovieArchetypeFrame.ts#AutoMovieArchetypeFrame.move

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Composes the rigid motion with the frame through `AutoMovieCoreTransform.of` and `AutoMovieCoreTransform.compose`.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The method only forwards the motion and frame to the core transform services; it computes no translation or rotation.
