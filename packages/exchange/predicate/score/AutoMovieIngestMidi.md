# src/score/AutoMovieIngestMidi.ts#AutoMovieIngestMidi.decode

## @evidence .agents/skills/contracts/clauses.md#format-decides

The MIDI events, tempo and time signatures decide the score.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#honest-findings

Bar generation is bounded by `MAX_SCORE_BARS` (100,000 bars in `src/internal/score/MAX_SCORE_BARS.ts`) for both quarter-clock (`src/internal/midi/decodeMidiScores.ts`) and time-code clocks (`src/internal/score/placeClockBars.ts`), and truncation is reported as an unsupported `meter` finding at the cut tick.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

Standard MIDI File (MIDI Association RP-001), SMPTE ST 12-1 and music21 are cited; note length constants cite their sources.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/score/AutoMovieIngestMidi.test.ts` calls the public function on unrelated tempos, meters, formats and damaged files. Passed in CI `unit (rest)` (job `160235514070`, commit `0c3c9c9833`).

- satisfied: true

# src/score/AutoMovieIngestMidi.ts#AutoMovieIngestMidi.read

## @evidence .agents/skills/contracts/clauses.md#format-decides

The MIDI events, tempo and time signatures decide the score.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#honest-findings

Bar generation is bounded by `MAX_SCORE_BARS` (100,000 bars in `src/internal/score/MAX_SCORE_BARS.ts`) for both quarter-clock (`src/internal/midi/decodeMidiScores.ts`) and time-code clocks (`src/internal/score/placeClockBars.ts`), and truncation is reported as an unsupported `meter` finding at the cut tick.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

Standard MIDI File (MIDI Association RP-001), SMPTE ST 12-1 and music21 are cited; note length constants cite their sources.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/score/AutoMovieIngestMidi.test.ts` calls the public function on unrelated tempos, meters, formats and damaged files. Passed in CI `unit (rest)` (job `160235514070`, commit `0c3c9c9833`).

- satisfied: true
