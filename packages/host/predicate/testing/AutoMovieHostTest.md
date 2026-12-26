# src/testing/AutoMovieHostTest.ts#AutoMovieHostTest.IOptions.observe

## @evidence .agents/skills/contracts/clauses.md#general-commands-and-explicit-state

The caller's observer of each case.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#atomic-publication-and-clean-release

A synchronous callback. Publishes no file and holds no lease, process or folder.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#delivered-results-and-honest-findings

A case is reported by its function name alone (`internal/testing/runProductionTests.ts:64-66`), so two files' equal names cannot be told apart. Repair: include the file.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#public-verification-on-unrelated-inputs

No test calls this public unit; `internal/testing/runProductionTests.test.ts` reaches it through the command. Repair: add a test through the public name that varies equal case names in two files.

- satisfied: false

# src/testing/AutoMovieHostTest.ts#AutoMovieHostTest.IOptions.select

## @evidence .agents/skills/contracts/clauses.md#general-commands-and-explicit-state

The caller's selection over the production's test files.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#atomic-publication-and-clean-release

Pure selection. Publishes no file and holds no lease, process or folder.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#delivered-results-and-honest-findings

It receives base names only (`runProductionTests.ts:20-33`), so equal names in two folders are selected together and cannot be told apart. Repair: pass production-relative paths.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#public-verification-on-unrelated-inputs

No test calls this public unit; `internal/testing/selectProductionTestFiles.test.ts` tests the command's selector, not this member. Repair: add a test through the public name that varies selections over nested files.

- satisfied: false

# src/testing/AutoMovieHostTest.ts#AutoMovieHostTest.run

## @evidence .agents/skills/contracts/clauses.md#general-commands-and-explicit-state

Runs the files the given production declares.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#atomic-publication-and-clean-release

Writes nothing and holds no process of its own.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#delivered-results-and-honest-findings

No case has a time limit (`runProductionTests.ts:56-66`), so one unsettled case never ends the run, and a case failure names no file (`:64`). Repair: state a limit and name file and case.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#public-verification-on-unrelated-inputs

No test calls this public unit; `internal/testing/runProductionTests.test.ts` varies order, import failures, selection and empty suites through the command. Repair: add a test through the public name that varies the same through `run`.

- satisfied: false
