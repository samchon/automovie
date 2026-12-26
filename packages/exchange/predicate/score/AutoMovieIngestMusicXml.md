# src/score/AutoMovieIngestMusicXml.ts#AutoMovieIngestMusicXml.decode

## @evidence .agents/skills/contracts/clauses.md#format-decides

The MusicXML elements decide the score. Parts are read as declared.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#honest-findings

Repeat expansion is bounded by `MAX_SCORE_BARS` (100,000 played bars in `src/internal/score/playScoreBars.ts`) with an explicit `repeat` finding where playback stops; `BEATS` and `STEPS` lookups in `src/internal/musicxml/decodeMusicXmlScore.ts` use `Object.hasOwn` to reject prototype keys with a finding; and `leastCommonMultiple` over `<divisions>` and `<time>` denominators checks `Number.isSafeInteger` and throws an explicit error on overflow.

- satisfied: true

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

Repeat expansion is bounded by `MAX_SCORE_BARS` (100,000 played bars in `src/internal/score/playScoreBars.ts`) with an explicit `repeat` finding where playback stops; `BEATS` and `STEPS` lookups in `src/internal/musicxml/decodeMusicXmlScore.ts` use `Object.hasOwn` to reject prototype keys with a finding; and `leastCommonMultiple` over `<divisions>` and `<time>` denominators checks `Number.isSafeInteger` and throws an explicit error on overflow.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

W3C MusicXML 4.0 and music21 are cited; grace, short and default quarter values cite their sources.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/score/AutoMovieIngestMusicXml.test.ts` calls the public function on unrelated parts, repeats, tempos and damaged files. Passed in CI `unit (rest)` (job `160235514070`, commit `0c3c9c9833`).

- satisfied: true
