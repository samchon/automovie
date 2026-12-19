# src/models/core/AutoMovieArchetype.ts#AutoMovieArchetype.prototype.reposed

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The source function `AutoMovieArchetype.reposed` replaces rest parts while keeping identity, dimensions and rest mass; `AutoMovieArchetype.test.ts` moves a door part and checks the new part placement with unchanged mass and ids, and `towedCart.test.ts` refuses a reposed wagon whose wheels share no transverse axle.

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Uses the core compiled model reader's `carry` operation to place the replacement parts and contact frames, then builds a new archetype from that result and the rest mass properties.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The method only calls the core reader's carry service and constructs the new holder; no relayout, line or grip calculation lives in Archetypes.
