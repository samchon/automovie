# src/models/core/AutoMovieArchetype.ts#AutoMovieArchetype.prototype.friction

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Delegates the measured material pair to `AutoMovieCoreModelMaterial.friction` through `resolveModelPartFriction`.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The `resolveModelPartFriction` helper only looks up the declared surface and the core measured pair or builds a refusal; it computes no friction coefficients.
