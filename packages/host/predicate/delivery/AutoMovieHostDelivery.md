# src/delivery/AutoMovieHostDelivery.ts#AutoMovieHostDelivery.decode

## @evidence .agents/skills/contracts/clauses.md#general-commands-and-explicit-state

Binary, file, expected clock, thresholds and runner come from the caller.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#atomic-publication-and-clean-release

Writes no file; each FFmpeg run ends before the result.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#delivered-results-and-honest-findings

Any failure reports the streams `uncovered` with its reason; no stream is invented (`internal/delivery/decodeDelivery.ts`).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#public-verification-on-unrelated-inputs

No test calls this public unit; `internal/delivery/decodeDelivery.test.ts` varies fractional clocks, several sound tracks, partial PCM and a refusing decoder. Repair: add a test through the public name that varies the same through `AutoMovieHostDelivery`.

- satisfied: false

# src/delivery/AutoMovieHostDelivery.ts#AutoMovieHostDelivery.readProbe

## @evidence .agents/skills/contracts/clauses.md#general-commands-and-explicit-state

Reads the boxes of the given file with the given sRGB code points.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#atomic-publication-and-clean-release

Read-only; publishes no file and holds no lease, process or folder.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#delivered-results-and-honest-findings

`internal/delivery/mp4/readMp4SampleTable.ts:22-46` bounds the sample count only by agreement of the tables, not by the file's size, and `readMp4DeliveryProbe.ts:127-145` walks every sample, so a tiny crafted file with a count near 4e9 does not return. Repair: refuse counts the file cannot hold.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#public-verification-on-unrelated-inputs

No test calls this public unit; `internal/delivery/mp4/readMp4DeliveryProbe.test.ts` varies colour, edits, offsets, AAC tracks and missing boxes. Repair: add a test through the public name that varies the same plus an oversized count.

- satisfied: false

# src/delivery/AutoMovieHostDelivery.ts#AutoMovieHostDelivery.referenceDecode

## @evidence .agents/skills/contracts/clauses.md#general-commands-and-explicit-state

Decodes the plan the caller gives.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#atomic-publication-and-clean-release

Writes no file; each FFmpeg run ends before the result.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#delivered-results-and-honest-findings

A lost input leaves the picture `uncovered` with its reason.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#public-verification-on-unrelated-inputs

No test calls this public unit; `internal/delivery/runDeliveryReferenceDecode.test.ts` varies clocks, sound tracks and a lost input. Repair: add a test through the public name that varies the same.

- satisfied: false
