# src/candidate/AutoMovieHostCandidate.ts#AutoMovieHostCandidate.outcome

## @evidence .agents/skills/contracts/clauses.md#general-commands-and-explicit-state

Decided by the record alone.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#atomic-publication-and-clean-release

Pure read. Publishes no file and holds no lease, process or folder.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#delivered-results-and-honest-findings

The record is not admitted: an unknown `request.type` throws a raw `TypeError` at `internal/candidate/readCandidateOutcome.ts:13`, and a record without `requests` fails the same way. Repair: admit every field the outcome reads and name the bad field.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#public-verification-on-unrelated-inputs

No test calls this public unit; `internal/candidate/rateCandidates.test.ts` and `runCandidateCommand.test.ts` reach `readCandidateOutcome` indirectly. Repair: add a test through the public name that varies each outcome and malformed records.

- satisfied: false

# src/candidate/AutoMovieHostCandidate.ts#AutoMovieHostCandidate.rate

## @evidence .agents/skills/contracts/clauses.md#general-commands-and-explicit-state

Groups the given records by their own production and commission; no module state.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#atomic-publication-and-clean-release

Pure computation. Publishes no file and holds no lease, process or folder.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#delivered-results-and-honest-findings

`internal/candidate/rateCandidates.ts:25-35` silently omits records of an unknown production; `:61` gives `NaN` counts for an unknown request type and `:65-66` `NaN` elapsed seconds for an invalid instant. Repair: admit each record first and refuse it by name.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#public-verification-on-unrelated-inputs

No test calls this public unit; `internal/candidate/rateCandidates.test.ts` varies productions, commissions, an empty ledger and cost units. Repair: add a test through the public name that varies the same plus refused records.

- satisfied: false

# src/candidate/AutoMovieHostCandidate.ts#AutoMovieHostCandidate.run

## @evidence .agents/skills/contracts/clauses.md#general-commands-and-explicit-state

Root and operation come from the caller; the record lives in the production layout.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#atomic-publication-and-clean-release

`internal/candidate/applyCandidate.ts:53-59` reads, changes and rewrites the record with no lease, so concurrent steps lose one, and `:59` writes it with plain `writeFile`, so a kill leaves it truncated. Repair: take a lease, write a sibling file and rename.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#delivered-results-and-honest-findings

`applyCandidate.ts:38` does not admit `command.output` for programmatic calls (only the CLI reader does, `readCandidateCommand.ts:159`), and `internal/production/layout/readProductionLayout.ts:75-76` joins it unchecked, so an output such as `../x` writes outside the records folder. Repair: apply the folder-name admission in the layout.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#public-verification-on-unrelated-inputs

No test calls this public unit; `internal/candidate/runCandidateCommand.test.ts` drives the command: present, open, refusal, rating, a non-JSON record. Repair: add a test through the public name that varies operations, roots, refusals and a concurrent step.

- satisfied: false

# src/candidate/AutoMovieHostCandidate.ts#AutoMovieHostCandidate.update

## @evidence .agents/skills/contracts/clauses.md#general-commands-and-explicit-state

Decided by the output name, record and change given; returns a new record.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#atomic-publication-and-clean-release

Pure transition; earlier records are not mutated. Publishes no file and holds no lease, process or folder.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#delivered-results-and-honest-findings

`internal/candidate/updateCandidateRecord.ts:53-55` compares `Date.parse` results, so an invalid instant gives `NaN`, passes the order check and is stored. `open` (`:10-21`) admits any commission, production and instant. Repair: refuse instants that do not parse and unknown names.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#public-verification-on-unrelated-inputs

No test calls this public unit; `internal/candidate/updateCandidateRecord.test.ts` varies ordering, equal instants and out-of-order steps. Repair: add a test through the public name that varies the same plus invalid instants.

- satisfied: false
