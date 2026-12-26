# src/page/AutoMovieHostPage.ts#AutoMovieHostPage.IServeDrawPageHandle.close

## @evidence .agents/skills/contracts/clauses.md#general-commands-and-explicit-state

Releases this run's server and files.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#atomic-publication-and-clean-release

`internal/page/serveProductionDrawPage.ts` runs every release step independently (`transport`, `archivePlugin`, `archives`, `bundleCache`, `server`, `page`, `linked`) and reports all errors (using `AggregateError` with the first as `cause` when multiple fail) so one failure never skips later cleanups. Verified on Windows in `internal/page/serveProductionDrawPage.test.ts`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#delivered-results-and-honest-findings

A failed close rejects; repeated calls share one result (`:100-103`).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#public-verification-on-unrelated-inputs

No test calls this public unit; `internal/page/serveProductionDrawPage.test.ts` closes served pages. Repair: add a test through the public name that varies successful and failing closes.

- satisfied: false

# src/page/AutoMovieHostPage.ts#AutoMovieHostPage.IServeDrawPageInput.begin

## @evidence .agents/skills/contracts/clauses.md#general-commands-and-explicit-state

The caller's observer of the server start.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#atomic-publication-and-clean-release

A failing acknowledgement closes the listening server (`internal/page/serveProductionDrawPage.ts:104-180`).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#delivered-results-and-honest-findings

The start is acknowledged only after the page's graph is served.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#public-verification-on-unrelated-inputs

No test calls this public unit; `internal/page/serveProductionDrawPage.test.ts` asserts the stages and a failing acknowledgement. Repair: add a test through the public name that varies the same.

- satisfied: false

# src/page/AutoMovieHostPage.ts#AutoMovieHostPage.IServeDrawPageInput.sdkIdentity

## @evidence .agents/skills/contracts/clauses.md#general-commands-and-explicit-state

The caller's SDK fingerprint, part of the archive identity.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#atomic-publication-and-clean-release

Read-only callback. Publishes no file and holds no lease, process or folder.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#delivered-results-and-honest-findings

Its rejection reaches the request that needed it.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#public-verification-on-unrelated-inputs

No test calls this public unit; No test passes it to `serveDrawPage`. Repair: add a test through the public name that varies two fingerprints over one archive.

- satisfied: false

# src/page/AutoMovieHostPage.ts#AutoMovieHostPage.archiveLocator

## @evidence .agents/skills/contracts/clauses.md#general-commands-and-explicit-state

Root and producer name come from the caller; the path includes the SDK fingerprint.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#atomic-publication-and-clean-release

Locates without preparing. Publishes no file and holds no lease, process or folder.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#delivered-results-and-honest-findings

Refuses a producer name or hash of another form with a message naming the expected form.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#public-verification-on-unrelated-inputs

`page/AutoMovieHostPage.test.ts` calls `archiveLocator`: it matches the archive path of one production, differs for another producer and refuses a bad hash and `../cloth`. CI `0c3c9c9833` job `unit (rest)` (160235514070) passed; host sources are unchanged since that commit.

- satisfied: true

# src/page/AutoMovieHostPage.ts#AutoMovieHostPage.findFreePort

## @evidence .agents/skills/contracts/clauses.md#general-commands-and-explicit-state

Asks the operating system.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#atomic-publication-and-clean-release

The probing server is closed before the number is returned.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#delivered-results-and-honest-findings

Documents that a later bind can fail.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#public-verification-on-unrelated-inputs

No test calls this public unit; `internal/inspect/serveInspectorPage.test.ts` reaches the helper when no port is given. Repair: add a test through the public name that varies repeated calls and a bind of the returned port.

- satisfied: false

# src/page/AutoMovieHostPage.ts#AutoMovieHostPage.serveDrawPage

## @evidence .agents/skills/contracts/clauses.md#general-commands-and-explicit-state

Module and Vite come from the caller; the page program serves any module's `subjects`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#atomic-publication-and-clean-release

`internal/page/serveProductionDrawPage.ts` writes both the linked draw program and the page inside `try` so a missing subject module removes the linked program folder, and sets `{ cause: error }` on the startup+cleanup `AggregateError`. Verified on Windows in `internal/page/serveProductionDrawPage.test.ts`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#delivered-results-and-honest-findings

`internal/page/settleProductionPageDependencies.ts` waits for Vite's graph without any time limit (`serveProductionDrawPage.ts:163`), so a stuck optimizer never ends. Repair: bound it by the silence budget and say which stage stopped.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#public-verification-on-unrelated-inputs

`internal/page/serveProductionDrawPage.test.ts` calls `AutoMovieHostPage.serveDrawPage` on Windows for a linked production with a missing subject module and for startup+close failure cleanup; concurrent runs, missing Vite environment and archive reuse are currently exercised on `serveProductionDrawPage`. Repair: route the remaining cases through `AutoMovieHostPage.serveDrawPage`.

- satisfied: false
