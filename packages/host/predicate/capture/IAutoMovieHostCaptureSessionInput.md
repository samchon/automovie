# src/capture/IAutoMovieHostCaptureSessionInput.ts#IAutoMovieHostCaptureSessionInput.observe

## @evidence .agents/skills/contracts/clauses.md#general-commands-and-explicit-state

The caller's observer of this session's requests.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#atomic-publication-and-clean-release

A synchronous callback. Publishes no file and holds no lease, process or folder.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#delivered-results-and-honest-findings

Receives the draw session's activity as it is.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#public-verification-on-unrelated-inputs

No test calls this public unit; `internal/capture/openCaptureSession.test.ts` checks that the session's observer is preferred. Repair: add a test through the public name that varies observers and stages.

- satisfied: false
