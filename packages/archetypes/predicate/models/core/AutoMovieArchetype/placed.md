# src/models/core/AutoMovieArchetype.ts#AutoMovieArchetype.prototype.placed

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The source function `AutoMovieArchetype.placed` composes a world placement with a declared contact frame; `AutoMovieArchetype.test.ts` checks the translated and quarter-turned door pull position and that an identity placement returns the rest frame.

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Delegates the placed contact frame to the compiled model pose's `placed`, which composes the placement with the compiled affordance frame.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The method only forwards the affordance id and placement to the compiled model pose and wraps its result.
