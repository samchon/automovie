# src/models/core/AutoMovieArchetype.ts#AutoMovieArchetype.prototype.friction

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The source function `AutoMovieArchetype.friction` returns a measured material pair for a part's declared surface and refuses an unknown part or unmeasured pair; `modelReaders.test.ts` checks the crossbow steel-on-steel coefficients and glass refusal, and `AutoMovieArchetype.test.ts` checks the missing-part refusal.

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Delegates the measured material pair to `AutoMovieCoreModelMaterial.friction` through `resolveModelPartFriction`.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The `resolveModelPartFriction` helper only looks up the declared surface and the core measured pair or builds a refusal; it computes no friction coefficients.
