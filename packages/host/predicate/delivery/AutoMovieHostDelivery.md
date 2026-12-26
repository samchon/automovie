# src/delivery/AutoMovieHostDelivery.ts#AutoMovieHostDelivery.decode

## @evidence .agents/skills/contracts/clauses.md#general-commands-and-explicit-state

The request supplies the artifact, clock, thresholds, binary and optional runner and meter. `decodeDelivery` reads the listed stream indices from the video log. Only a listing with audio prepares an MP4 track reader, and each request reads its own header.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#atomic-publication-and-clean-release

`readMp4File` closes the file before the audio passes start. `decodeDelivery` starts the passes in listing order and waits for them together. `decodeDeliveryAudio` reports a failed meter or decoder on that pass so another run can finish. Decoding publishes no files.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#delivered-results-and-honest-findings

A failed video pass reports the decoder reason and marks the unlisted sound uncovered. `prepareDeliveryAudioTracks` attributes a header failure to each selected stream and a bad edit to the affected track. `runDeliveryAudioDecode` keeps successful streams beside failures, with roles, languages and presented durations from that request's MP4 header.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#public-verification-on-unrelated-inputs

`src/delivery/AutoMovieHostDelivery.test.ts` calls `decode` with a fractional frame clock, video alone, two tracks with different languages, roles, silence and padding, and a changed header at the same path. It delays the first open and first audio completion independently, checks one open and close per audio listing, and varies a missing movie, invalid duration, decoder refusal, partial PCM and meter failure.

- satisfied: true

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
