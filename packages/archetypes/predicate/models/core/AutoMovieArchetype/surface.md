# src/models/core/AutoMovieArchetype.ts#AutoMovieArchetype.prototype.surface

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The source function `AutoMovieArchetype.surface` returns a part's declared surface material or null; `modelReaders.test.ts` reads the crossbow's steel surface, and `AutoMovieArchetype.test.ts` checks both a declared material and the null for a missing part.

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Reads the material its producer declared from the compiled model's stored surface map.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The method only indexes the stored declared surfaces; no material value is calculated.
