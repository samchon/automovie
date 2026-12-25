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

`internal/review/recordReviewPlayback.ts:86-92` records straight into `out/playback.webm`, overwriting an earlier one and leaving a partial file on failure; the inspector default reuses one folder (`internal/review/runReviewCommand.ts:52-70`); `:101-103` lets a browser close error replace the recording's error. Repair: stage in a fresh folder and rename.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#delivered-results-and-honest-findings

`seconds` and `timeout` are not admitted (`recordReviewPlayback.ts:28-30`, `:178`): `NaN` or `Infinity` ends the recording at once. `fitWindow` and `playFrames` (`:85-91`) run outside the silence limit, so a `play()` that never settles hangs, against the documented throw. Repair: admit both numbers and bound every page call.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#public-verification-on-unrelated-inputs

No test calls this public unit; `internal/review/recordReviewPlayback.test.ts` varies a startup error, an upright film and an incomplete playback. Repair: add a test through the public name that varies the same plus invalid seconds and a hung page.

- satisfied: false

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
