# src/models/core/AutoMovieArchetypeBand.ts#AutoMovieArchetypeBand.across

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The source function `AutoMovieArchetypeBand.across` spans the finite read figures of a dimension, skips rows without that dimension and refuses a fixed end that excludes a read figure or a set with no figure; `AutoMovieArchetypeBand.test.ts` checks the read span, skipped row, extended fixed ends and both refusals.

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Function `AutoMovieArchetypeBand.across` packages the supplied catalogue rows, dimension key, metre unit, source citation and optional fixed endpoints into a plain `IAutoMovieModelFigures` observation record for the model compiler to span and verify.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The method returns the unprocessed observation record directly without scanning rows, computing min/max extrema or enforcing bounds locally; the model compiler computes and validates the band.
