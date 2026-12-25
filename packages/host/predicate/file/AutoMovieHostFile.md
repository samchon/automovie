# src/file/AutoMovieHostFile.ts#AutoMovieHostFile.hash

## @evidence .agents/skills/contracts/clauses.md#general-commands-and-explicit-state

Hashes the given file.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#atomic-publication-and-clean-release

Streams a read; publishes no file and holds no lease, process or folder.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#delivered-results-and-honest-findings

A read failure rejects; no digest stands for an absent file.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#public-verification-on-unrelated-inputs

`internal/review/reviewPublishedFile.test.ts:494-498` only compares a stored digest with this function, which proves no digest value; `internal/file/createInstalledFileHash.test.ts` tests a cache over `hashFile`. Repair: compare known SHA-256 vectors for an empty, a large and a missing file.

- satisfied: false
