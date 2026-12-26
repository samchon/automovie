# src/inspect/AutoMovieHostInspect.ts#AutoMovieHostInspect.IServedPage.close

## @evidence .agents/skills/contracts/clauses.md#general-commands-and-explicit-state

Releases what this server holds.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#atomic-publication-and-clean-release

`internal/inspect/serveInspectorPage.ts:39-49` nests `finally`, so a later cleanup error replaces an earlier one, and `:82-85` builds its `AggregateError` without the startup failure as `cause`. Repair: collect all errors and set `cause`.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#delivered-results-and-honest-findings

A failed close rejects; repeated calls share one result (`serveInspectorPage.ts:50-53`).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#public-verification-on-unrelated-inputs

No test calls this public unit; `internal/inspect/serveInspectorPage.test.ts` closes served pages and removes them after failures. Repair: add a test through the public name that varies successful and failing closes.

- satisfied: false

# src/inspect/AutoMovieHostInspect.ts#AutoMovieHostInspect.formatUrl

## @evidence .agents/skills/contracts/clauses.md#general-commands-and-explicit-state

Formats the given pairs in their order.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#atomic-publication-and-clean-release

Pure formatting. Publishes no file and holds no lease, process or folder.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#delivered-results-and-honest-findings

`internal/inspect/formatInspectorUrl.ts:12` appends `?` even when `base` already has a query, giving a malformed address without refusal. Repair: append through `URL.searchParams` or refuse such a base.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#public-verification-on-unrelated-inputs

`internal/inspect/formatInspectorUrl.test.ts` calls `formatUrl` with repeated keys, plus against space, non-ASCII text and a full capture request that reads back equal. CI `0c3c9c9833` job `unit (rest)` (160235514070) passed; host sources are unchanged since that commit.

- satisfied: true

# src/inspect/AutoMovieHostInspect.ts#AutoMovieHostInspect.servePage

## @evidence .agents/skills/contracts/clauses.md#general-commands-and-explicit-state

Module, props, port and capture command come from the caller; viewer and Vite from the production.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#atomic-publication-and-clean-release

`internal/inspect/serveInspectorPage.ts:82-85` reports startup and cleanup failures without the startup failure as `cause`, and `:39-49` lets a later cleanup error replace an earlier one. Repair: collect all errors and set `cause`.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#delivered-results-and-honest-findings

A taken port or a failed start rejects; `subjects` receives `null` when no props are given.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#public-verification-on-unrelated-inputs

No test calls this public unit; `internal/inspect/serveInspectorPage.test.ts` varies ports, props, a failed start and a taken port. Repair: add a test through the public name that varies the same.

- satisfied: false
