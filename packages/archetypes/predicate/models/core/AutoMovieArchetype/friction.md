# src/models/core/AutoMovieArchetype.ts#AutoMovieArchetype.prototype.friction

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The source function `AutoMovieArchetype.friction` returns a measured material pair for a part's declared surface and refuses an unknown part or unmeasured pair; `modelReaders.test.ts` checks the crossbow steel-on-steel coefficients and glass refusal, and `AutoMovieArchetype.test.ts` checks the missing-part refusal.

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Delegates the part's declared surface, its measured pair and both refusals to `AutoMovieCoreCompiledModel.friction`.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Archetypes holds no lookup of the surface or the pair and computes no friction coefficients.
