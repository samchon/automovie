# src/review/AutoMovieHostReview.ts#AutoMovieHostReview.readObservation

## @evidence .agents/skills/contracts/clauses.md#general-commands-and-explicit-state

Admits any stored receipt value.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#atomic-publication-and-clean-release

Pure admission. Publishes no file and holds no lease, process or folder.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#delivered-results-and-honest-findings

`internal/review/readReviewObservation.ts:46-48` admits an infinite second (JSON `1e999`) when `observed` is null, and `:183-188` admits any pick `u` and `v`. Repair: require finite seconds and fractions from 0 to 1.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#public-verification-on-unrelated-inputs

Public use is one accepted round trip (`internal/review/reviewPublishedFile.test.ts:500-507`); refusals are tested only on `readReviewObservation`. Repair: refuse malformed receipts through the public name.

- satisfied: false

# src/review/AutoMovieHostReview.ts#AutoMovieHostReview.recordPlayback

## @evidence .agents/skills/contracts/clauses.md#general-commands-and-explicit-state

Records any page that declares `window.__automoviePlayback`, with the given browser.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#atomic-publication-and-clean-release

`internal/review/recordReviewPlayback.ts` stages into a private sibling `.playback-*/playback.webm` folder and atomically renames over `out/playback.webm` only after recording stops cleanly, preserving any earlier `playback.webm` on failure or hang, and preserves the primary recording error as `cause` when `browser.close()` or staging cleanup also throws. Verified on Windows in `internal/review/recordReviewPlayback.test.ts`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#delivered-results-and-honest-findings

`internal/review/recordReviewPlayback.ts` admits finite nonnegative `seconds` and finite positive `timeout` before launching Chromium, and bounds `readFilm`, `fitWindow`, `screencast.start`, `playFrames` and `screencast.stop` under silence/timeout budgets so a hung page rejects instead of hanging. Verified on Windows in `internal/review/recordReviewPlayback.test.ts`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#public-verification-on-unrelated-inputs

`internal/review/recordReviewPlayback.test.ts` calls `AutoMovieHostReview.recordPlayback` directly on Windows, varying invalid `seconds`/`timeout`, hung `play()`, failing `play()` combined with failing `browser.close()`, and preservation of an existing `playback.webm`, alongside startup error, upright film and incomplete playback cases.

- satisfied: true

# src/review/AutoMovieHostReview.ts#AutoMovieHostReview.reviewFile

## @evidence .agents/skills/contracts/clauses.md#general-commands-and-explicit-state

Operation, root, environment and pick capture come from the caller.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#atomic-publication-and-clean-release

`internal/review/reviewPublishedFile.ts:132-141` writes `review.json` in place with `wx`, so a kill leaves a partial receipt, and a failing unlink replaces the cause. Repair: write a sibling file and link or rename it.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#delivered-results-and-honest-findings

Refuses a blocked publication and keeps unresolved cut or timing visible instead of guessing.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#public-verification-on-unrelated-inputs

No test calls this public unit; `internal/review/reviewPublishedFile.test.ts` varies frames, ranges, rebinds, blocked publications and picks on `reviewPublishedFile`. Repair: add a test through the public name that varies the same through `reviewFile`.

- satisfied: false
