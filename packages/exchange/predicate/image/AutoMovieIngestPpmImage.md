# src/image/AutoMovieIngestPpmImage.ts#AutoMovieIngestPpmImage.decodeAll

## @evidence .agents/skills/contracts/clauses.md#format-decides

The PPM headers and the caller's budgets decide the result.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#honest-findings

`src/internal/ppm/readPpmImage.ts:37` rejects budgets of zero or less, so a NaN `maxPixels` or `maxHeaderBytes` passes and disables the limit. Repair: require positive safe integers.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

The Netpbm `ppm(5)` format; both budgets are the caller's, and exceeding one throws.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/internal/ppm/decodePpmImage.test.ts` calls it on multiple images, damaged headers and budgets. Passed in CI `unit (rest)` (job `160235514070`, commit `0c3c9c9833`).

- satisfied: true

# src/image/AutoMovieIngestPpmImage.ts#AutoMovieIngestPpmImage.decode

## @evidence .agents/skills/contracts/clauses.md#format-decides

The PPM header and the caller's budgets decide the result.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#honest-findings

`src/internal/ppm/readPpmImage.ts:37` rejects budgets of zero or less, so a NaN `maxPixels` or `maxHeaderBytes` passes and disables the limit. Repair: require positive safe integers.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

The Netpbm `ppm(5)` format.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

No test calls the public `decode`; the tests call the internal decoder. Repair: add public tests on unrelated images.

- satisfied: false
