# src/models/core/AutoMovieArchetype.ts#AutoMovieArchetype.prototype.articulate

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The source function `AutoMovieArchetype.articulate` returns a new archetype posed at the stated joint travels, keeps the original at rest, and refuses a travel beyond a limit; `AutoMovieArchetype.test.ts` checks the door hinge pose, reported state and out-of-range refusal, while the model cases pose their declared joints within limits.

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Asks the core compiled model reader for the pose at the stated travels and returns a new archetype carrying that reader result.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The method only forwards the state to `reader.pose`, wraps its result and copies the state; posing is the core compiler service.
