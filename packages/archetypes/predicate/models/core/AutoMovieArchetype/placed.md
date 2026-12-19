# src/models/core/AutoMovieArchetype.ts#AutoMovieArchetype.prototype.placed

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The source function `AutoMovieArchetype.placed` composes a world placement with a declared contact frame; `AutoMovieArchetype.test.ts` checks the translated and quarter-turned door pull position and that an identity placement returns the rest frame.

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Delegates placement composition to `AutoMovieCoreTransform.compose` using the compiler-provided affordance frame.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The method only forwards the placement and the stored affordance frame to the core transform service.
