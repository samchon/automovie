# src/models/core/AutoMovieArchetype.ts#AutoMovieArchetype.prototype.jointMoment

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The source function `AutoMovieArchetype.jointMoment` reports the finite inertia carried about a turning joint's axis and refuses a non-joint id; `AutoMovieArchetype.test.ts` checks the door hinge's positive moment and the refusal for the pull site.

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Delegates the carried-mass inertia about a joint axis to `AutoMovieCoreCompiledModel.jointMoment`.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The method directly calls the core compiled model service; no mass or inertia sum is hidden in Archetypes.
