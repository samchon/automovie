# src/score/AutoMovieIngestMidi.ts#AutoMovieIngestMidi.decode

## @evidence .agents/skills/contracts/clauses.md#format-decides

The MIDI events, tempo and time signatures decide the score.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#honest-findings

Bars are generated with no bound over the file's delta times (`src/internal/midi/decodeMidiScores.ts:163`, and `src/internal/score/placeClockBars.ts:51` for time-code clocks), so a few bytes can ask for hundreds of millions of bars. Repair: bound the bar count and report where the score was cut.

- satisfied: false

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

Bars are generated with no bound over the file's delta times (`src/internal/midi/decodeMidiScores.ts:163`, and `src/internal/score/placeClockBars.ts:51` for time-code clocks), so a few bytes can ask for hundreds of millions of bars. Repair: bound the bar count and report where the score was cut.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Standard MIDI File (MIDI Association RP-001), SMPTE ST 12-1 and music21 are cited; note length constants cite their sources.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/score/AutoMovieIngestMidi.test.ts` calls the public function on unrelated tempos, meters, formats and damaged files. Passed in CI `unit (rest)` (job `160235514070`, commit `0c3c9c9833`).

- satisfied: true
