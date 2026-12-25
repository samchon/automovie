# src/commandLine/run.ts#run

## @evidence .agents/skills/contracts/clauses.md#general-commands-and-explicit-state

Dispatches `argv` through the one command table (`HOST_COMMANDS`); every command serves any production.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#atomic-publication-and-clean-release

Only `export` (`internal/export/runExportCommand.ts:32-33`) and `inspect` (`internal/inspect/runInspectCommand.ts:57-58`) handle interrupts. An interrupt during `render`, `capture` or `physics` ends the process without `finally`, leaving `.render-*`, `frames-*`, `.physics-*` or page files. Repair: abort on the first signal in the dispatcher and let each command release.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#delivered-results-and-honest-findings

Returns the command's exit code; findings are printed by the command.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#public-verification-on-unrelated-inputs

`internal/export/cancelExport.test.ts` calls `run` and interrupts loading and resource reads with `SIGINT` and `SIGTERM`; `exportCommand.test.ts` calls `run` over preview, strict refusal, a cut, an authored format, byte budgets and failed cleanup. Dispatch of an unknown command is tested only through `runHostCommand`. Signal behaviour on Windows is unverified. CI `0c3c9c9833` job `unit (rest)` (160235514070) passed; host sources are unchanged since that commit.

- satisfied: true
