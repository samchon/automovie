# src/models/core/AutoMovieArchetypeBand.ts#AutoMovieArchetypeBand.across

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The source function `AutoMovieArchetypeBand.across` spans the finite read figures of a dimension, skips rows without that dimension and refuses a fixed end that excludes a read figure or a set with no figure; `AutoMovieArchetypeBand.test.ts` checks the read span, skipped row, extended fixed ends and both refusals.

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Delegates spanning the read rows' figures and fixed ends to `AutoMovieCoreModelCompiler.band`.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The method only forwards the rows, dimension, source and fixed ends to the core compiler's band service.
