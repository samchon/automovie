# src/production/AutoMovieHostProduction.ts#AutoMovieHostProduction.ICheckContext.hashFile

## @evidence .agents/skills/contracts/clauses.md#general-commands-and-explicit-state

Hashes the named file.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#atomic-publication-and-clean-release

Read-only. Publishes no file and holds no lease, process or folder.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#delivered-results-and-honest-findings

A changed file is read again; a missing one rejects.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#public-verification-on-unrelated-inputs

No test calls this public unit; `internal/production/check/createProductionCheckMediaHash.test.ts` covers the cache. Repair: add a test through the public name that varies files changed between reads.

- satisfied: false

# src/production/AutoMovieHostProduction.ts#AutoMovieHostProduction.ICheckContext.hashInputs

## @evidence .agents/skills/contracts/clauses.md#general-commands-and-explicit-state

Resolves names under the production or its checkout and the given module's local sources.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#atomic-publication-and-clean-release

Read-only. Publishes no file and holds no lease, process or folder.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#delivered-results-and-honest-findings

Throws when nothing is named or a file lies outside (`internal/production/check/createProductionCheckInputScope.ts`).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#public-verification-on-unrelated-inputs

No test calls this public unit; `internal/production/check/createProductionCheckInputScope.test.ts` covers the scope. Repair: add a test through the public name that varies inputs inside and outside.

- satisfied: false

# src/production/AutoMovieHostProduction.ts#AutoMovieHostProduction.ICheckContext.isCheckoutRevision

## @evidence .agents/skills/contracts/clauses.md#general-commands-and-explicit-state

Compares with the checkout of the given production.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#atomic-publication-and-clean-release

Read-only Git reads. Publishes no file and holds no lease, process or folder.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#delivered-results-and-honest-findings

Anything but a clean checkout of that commit is `false` (`internal/production/check/runProductionCheck.ts:102-106`).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#public-verification-on-unrelated-inputs

No test calls this public unit; `internal/production/check/runProductionCheck.test.ts` covers checkouts. Repair: add a test through the public name that varies clean, dirty and foreign revisions.

- satisfied: false

# src/production/AutoMovieHostProduction.ts#AutoMovieHostProduction.ICheckContext.readSdkIdentity

## @evidence .agents/skills/contracts/clauses.md#general-commands-and-explicit-state

Reads the packages the production has installed.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#atomic-publication-and-clean-release

Read-only. Publishes no file and holds no lease, process or folder.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#delivered-results-and-honest-findings

`internal/production/imports/createProductionSdkReader.ts` caches at most `MAX_LS_TREE_ENTRIES = 64` `ls-tree` listings and states no origin for that number (past it the oldest listing is dropped, which costs only time). Repair: state why 64.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#public-verification-on-unrelated-inputs

No test calls this public unit; `internal/production/check/runProductionCheck.test.ts` changes SDK runtimes; `createProductionSdkReader.test.ts` covers the reader. Repair: add a test through the public name that varies installed, linked and Git-managed SDKs.

- satisfied: false

# src/production/AutoMovieHostProduction.ts#AutoMovieHostProduction.ICheckKind.read

## @evidence .agents/skills/contracts/clauses.md#general-commands-and-explicit-state

A production's own kind judges its own evidence; the host names no kind of subject.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#atomic-publication-and-clean-release

Receives a read-only context.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#delivered-results-and-honest-findings

Its error becomes `unobserved` with the reason (`internal/production/check/evaluateProductionCheck.ts`).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#public-verification-on-unrelated-inputs

No test calls this public unit; `internal/production/check/runProductionCheck.test.ts` keeps and re-reads an added kind. Repair: add a test through the public name that varies added kinds that read, refuse and throw.

- satisfied: false

# src/production/AutoMovieHostProduction.ts#AutoMovieHostProduction.ICheckReceipt.isCurrent

## @evidence .agents/skills/contracts/clauses.md#general-commands-and-explicit-state

Compares the kept identity with the present check, inputs and format.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#atomic-publication-and-clean-release

Read-only. Publishes no file and holds no lease, process or folder.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#delivered-results-and-honest-findings

A changed identity reads `stale`, never `passed`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#public-verification-on-unrelated-inputs

No test calls this public unit; `internal/production/check/runProductionCheck.test.ts` changes criteria and inputs. Repair: add a test through the public name that varies the same.

- satisfied: false

# src/production/AutoMovieHostProduction.ts#AutoMovieHostProduction.ICheckRunner.admits

## @evidence .agents/skills/contracts/clauses.md#general-commands-and-explicit-state

Each kind decides for its own checks.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#atomic-publication-and-clean-release

Pure predicate. Publishes no file and holds no lease, process or folder.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#delivered-results-and-honest-findings

A check that cannot run is judged from kept evidence, as documented (`evaluateProductionCheck.ts:46`).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#public-verification-on-unrelated-inputs

No test calls this public unit; `internal/production/check/runProductionCheck.test.ts` runs built-in and added kinds. Repair: add a test through the public name that varies admitted and refused checks.

- satisfied: false

# src/production/AutoMovieHostProduction.ts#AutoMovieHostProduction.ICheckRunner.execute

## @evidence .agents/skills/contracts/clauses.md#general-commands-and-explicit-state

The kind runs with the given context.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#atomic-publication-and-clean-release

Its receipt is staged and renamed (`internal/production/check/writeProductionCheckReceipt.ts`).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#delivered-results-and-honest-findings

A thrown error is a failed check, and `retained: false` keeps no receipt.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#public-verification-on-unrelated-inputs

No test calls this public unit; `internal/production/check/runProductionCheck.test.ts` and `CHECK_COMMAND.test.ts` execute checks. Repair: add a test through the public name that varies passing, throwing and unretained runs.

- satisfied: false

# src/production/AutoMovieHostProduction.ts#AutoMovieHostProduction.ICheckRunner.inputs

## @evidence .agents/skills/contracts/clauses.md#general-commands-and-explicit-state

The kind names the digests; the host adds the check and the format.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#atomic-publication-and-clean-release

Read-only. Publishes no file and holds no lease, process or folder.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#delivered-results-and-honest-findings

Inputs that change during a run are reported as changed.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#public-verification-on-unrelated-inputs

No test calls this public unit; `internal/production/check/runProductionCheck.test.ts` changes inputs. Repair: add a test through the public name that varies the same.

- satisfied: false

# src/production/AutoMovieHostProduction.ts#AutoMovieHostProduction.ICheckRunner.judge

## @evidence .agents/skills/contracts/clauses.md#general-commands-and-explicit-state

The kind judges its own observation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#atomic-publication-and-clean-release

Pure judgement. Publishes no file and holds no lease, process or folder.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#delivered-results-and-honest-findings

Without it the kept outcome counts, as documented.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#public-verification-on-unrelated-inputs

No test calls this public unit; `internal/production/check/runProductionCheck.test.ts` re-judges kept measurements. Repair: add a test through the public name that varies kinds with and without `judge`.

- satisfied: false

# src/production/AutoMovieHostProduction.ts#AutoMovieHostProduction.IChecks.sources

## @evidence .agents/skills/contracts/clauses.md#general-commands-and-explicit-state

Source identities of the loaded check module.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#atomic-publication-and-clean-release

Read-only map. Publishes no file and holds no lease, process or folder.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#delivered-results-and-honest-findings

A source the entry did not load is refused.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#public-verification-on-unrelated-inputs

No test calls this public unit; `internal/production/imports/loadProductionCheckModule.test.ts` binds sources to read bytes. Repair: add a test through the public name that varies ESM, CommonJS and foreign sources.

- satisfied: false

# src/production/AutoMovieHostProduction.ts#AutoMovieHostProduction.IRunCheckInput.capture

## @evidence .agents/skills/contracts/clauses.md#general-commands-and-explicit-state

The caller's capture adapter with authored arguments.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#atomic-publication-and-clean-release

The capture owns its publication; the host verifies the record digest afterwards (`internal/production/check/kinds/CAPTURE_CHECK.ts:111-119`).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#delivered-results-and-honest-findings

A failed capture is `failed` and keeps no receipt (`CAPTURE_CHECK.ts:94-101`).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#public-verification-on-unrelated-inputs

No test calls this public unit; `internal/production/check/runProductionCheck.test.ts` supplies adapters to the internal runner. Repair: add a test through the public name that varies completing, failing and replaced records.

- satisfied: false

# src/production/AutoMovieHostProduction.ts#AutoMovieHostProduction.IRunCheckInput.measurementSources

## @evidence .agents/skills/contracts/clauses.md#general-commands-and-explicit-state

Source hashes of the given module file.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#atomic-publication-and-clean-release

Read-only. Publishes no file and holds no lease, process or folder.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#delivered-results-and-honest-findings

Its hashes join the measurement's inputs.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#public-verification-on-unrelated-inputs

No test calls this public unit; `internal/production/check/runProductionCheck.test.ts` reaches it through the internal runner. Repair: add a test through the public name that varies changed and unchanged sources.

- satisfied: false

# src/production/AutoMovieHostProduction.ts#AutoMovieHostProduction.importModule

## @evidence .agents/skills/contracts/clauses.md#general-commands-and-explicit-state

`internal/production-check/importProductionCheckEntry.mts:7` is a plain `import(url)`, so a second call in one process returns Node's cached module although the file changed. `loadChecks` refuses that case; this unit does not. Repair: refuse a changed, already loaded entry.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#atomic-publication-and-clean-release

The import hooks are scoped to the call (`internal/production/imports/withProductionImports.ts`).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#delivered-results-and-honest-findings

A load error rejects with Node's error.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#public-verification-on-unrelated-inputs

No test calls this public unit; `internal/production/imports/importProductionModule.test.ts` varies reserved path characters and admitted specifiers. Repair: add a test through the public name that varies the same plus a changed entry.

- satisfied: false

# src/production/AutoMovieHostProduction.ts#AutoMovieHostProduction.loadChecks

## @evidence .agents/skills/contracts/clauses.md#general-commands-and-explicit-state

Loads the check module the caller names; refuses a module Node already holds instead of answering from it.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#atomic-publication-and-clean-release

Runs no target and writes nothing.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#delivered-results-and-honest-findings

Refuses malformed target lists and kinds by name.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#public-verification-on-unrelated-inputs

No test calls this public unit; `internal/production/imports/loadProductionCheckModule.test.ts` varies ESM, CommonJS, kinds and refusals. Repair: add a test through the public name that varies the same.

- satisfied: false

# src/production/AutoMovieHostProduction.ts#AutoMovieHostProduction.loadModule

## @evidence .agents/skills/contracts/clauses.md#general-commands-and-explicit-state

Resolves from the given production's `package.json` when called.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#atomic-publication-and-clean-release

Read-only. Publishes no file and holds no lease, process or folder.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#delivered-results-and-honest-findings

Distinguishes a missing package from one that fails to load, keeping the `cause`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#public-verification-on-unrelated-inputs

No test calls this public unit; `internal/production/imports/loadProductionDependency.test.ts` varies present, missing and failing packages. Repair: add a test through the public name that varies the same.

- satisfied: false

# src/production/AutoMovieHostProduction.ts#AutoMovieHostProduction.readRevision

## @evidence .agents/skills/contracts/clauses.md#general-commands-and-explicit-state

Reads the Git state of the given production.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#atomic-publication-and-clean-release

Read-only Git reads. Publishes no file and holds no lease, process or folder.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#delivered-results-and-honest-findings

`internal/production/readProductionRevision.ts:6-23` runs Git with Node's 1 MiB output limit and no timeout, and `:32-33` turns any error, such as a large dirty tree overflowing it, into `unrecorded`. Repair: stream or raise the limit and report failures other than absent Git.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#public-verification-on-unrelated-inputs

No test calls this public unit; `internal/production/readProductionRevision.test.ts` varies no checkout, no commit and dirty trees. Repair: add a test through the public name that varies the same plus a very large tree.

- satisfied: false

# src/production/AutoMovieHostProduction.ts#AutoMovieHostProduction.runCheck

## @evidence .agents/skills/contracts/clauses.md#general-commands-and-explicit-state

A measurement receipt's identity (`internal/production/check/kinds/MEASURE_CHECK.ts:17-18`) omits the installed SDK, which `VALIDATE_CHECK.ts:23-24` includes, so a `measure` that calculates with the SDK keeps a `passed` receipt after an upgrade. `runProductionCheck.test.ts` asserts that choice. Repair: add the SDK identity or state the exclusion in the contract.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#atomic-publication-and-clean-release

Receipts are staged and renamed; concurrent writes are refused.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#delivered-results-and-honest-findings

`internal/production/check/inspectProductionCheckReview.ts:34-37` tests `fromFrame < 0 || fromFrame >= endFrame`, which admits `NaN` and fractional frames. Repair: require safe integers.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#public-verification-on-unrelated-inputs

No test calls this public unit; `internal/production/check/runProductionCheck.test.ts`, `check.test.ts` and `CHECK_COMMAND.test.ts` vary criteria, SDKs, checkouts and added kinds. Repair: add a test through the public name that varies the same through `runCheck`.

- satisfied: false
