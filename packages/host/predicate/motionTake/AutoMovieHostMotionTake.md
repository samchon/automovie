# src/motionTake/AutoMovieHostMotionTake.ts#AutoMovieHostMotionTake.open

## @evidence .agents/skills/contracts/clauses.md#general-commands-and-explicit-state

`internal/motionTake/readMotionTakeSource.ts:145-148` keeps module maps of loaded files and installs, so an earlier call changes what a later one in the same process does (`:59-95` refuses a changed source). Repair: hold that state in an object the caller passes, or load the source in a fresh process.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#atomic-publication-and-clean-release

The artifact is staged and linked to an unused name, but `internal/motionTake/writeMotionTakeArtifact.ts:36-41` lets an unlink or `rmdir` failure in `finally` replace the publication's error. Repair: report both with the publication as `cause`.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#delivered-results-and-honest-findings

A changed input plays as built today with a warning naming it; a refused open returns the admitted cut as partial data.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#public-verification-on-unrelated-inputs

No test calls this public unit; `internal/motionTake/prepareMotionTake.test.ts` and `runMotionTakeCommand.test.ts` vary save, reopen, branch, changed sources and refusals. Repair: add a test through the public name that varies the same through `open`.

- satisfied: false
