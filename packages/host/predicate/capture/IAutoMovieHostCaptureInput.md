# src/capture/IAutoMovieHostCaptureInput.ts#IAutoMovieHostCaptureInput.admitFolder

## @evidence .agents/skills/contracts/clauses.md#general-commands-and-explicit-state

The caller's own admission of the folder.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#atomic-publication-and-clean-release

Called before any capture artifact is written (`internal/capture/capturePreparedSession.ts:53`).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#delivered-results-and-honest-findings

Its refusal rejects the capture.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#public-verification-on-unrelated-inputs

No test calls this public unit; No host test passes it. Repair: add a test through the public name that varies an admitted and a refused folder.

- satisfied: false
