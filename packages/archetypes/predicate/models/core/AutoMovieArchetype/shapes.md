# src/models/core/AutoMovieArchetype.ts#AutoMovieArchetype.prototype.shapes

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The source function `AutoMovieArchetype.shapes` returns the posed colliders in model space; `AutoMovieArchetype.test.ts` checks the door's collider list changes with hinge pose, and the shared case helpers read colliders through this operation to measure every case model's extents and gaps.

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Reads the colliders of the posed model from the core compiled model pose's `shapes` operation.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The method only returns the core pose's shapes; no collision shape is built in Archetypes.
