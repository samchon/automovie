# src/score/AutoMovieIngestMusicXml.ts#AutoMovieIngestMusicXml.decode

## @evidence .agents/skills/contracts/clauses.md#format-decides

The MusicXML elements decide the score. Parts are read as declared.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#honest-findings

A repeat `times` of any size drives the playback loop (`src/internal/score/playScoreBars.ts:58`); `BEATS[unit]` reads prototype keys such as `constructor` and yields a NaN tempo with no finding (`src/internal/musicxml/decodeMusicXmlScore.ts:302`, table at `:431`); and the least common multiple of huge divisions has no safe-integer check (`:69`, `:79`). Repair: bound repeats, look up own keys only, and refuse an unsafe division by name.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

W3C MusicXML 4.0 and music21 are cited; grace, short and default quarter values cite their sources.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/score/AutoMovieIngestMusicXml.test.ts` calls the public function on unrelated parts, repeats, tempos and damaged files. Passed in CI `unit (rest)` (job `160235514070`, commit `0c3c9c9833`).

- satisfied: true

# src/score/AutoMovieIngestMusicXml.ts#AutoMovieIngestMusicXml.read

## @evidence .agents/skills/contracts/clauses.md#format-decides

The MusicXML elements decide the score. Parts are read as declared.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#honest-findings

A repeat `times` of any size drives the playback loop (`src/internal/score/playScoreBars.ts:58`); `BEATS[unit]` reads prototype keys such as `constructor` and yields a NaN tempo with no finding (`src/internal/musicxml/decodeMusicXmlScore.ts:302`, table at `:431`); and the least common multiple of huge divisions has no safe-integer check (`:69`, `:79`). Repair: bound repeats, look up own keys only, and refuse an unsafe division by name.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

W3C MusicXML 4.0 and music21 are cited; grace, short and default quarter values cite their sources.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/score/AutoMovieIngestMusicXml.test.ts` calls the public function on unrelated parts, repeats, tempos and damaged files. Passed in CI `unit (rest)` (job `160235514070`, commit `0c3c9c9833`).

- satisfied: true
