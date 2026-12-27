---
name: tooling
description: Maintains the shared test runner, comparison helpers, the SDK boundary check and predicate statements.
---

# Shared tooling

## Test runner

- Load each module once across all test files in a run. Let Node load installed packages. Bundling a second copy can install an addon into a different `three`. Declare each imported installed package in the importing package's manifest.
- Build from the current sources on every run. Vitest's `fsModuleCache` keys a test file by its own text, so keep it off.
- Give each run its own output folder. Remove another run's folder only after its process has exited.
- Enforce each file's time limit outside the worker. A loop that never yields blocks the worker's timers. Set the file limit above every test's own limit. Mark a stopped file `not finished`, fail the run and continue with the remaining files.

After changing the runner, run one suite before and after editing a workspace source it uses. Also run one suite per case.

- Importing a library addon
- Replacing modules
- Using a source that locates files beside itself

## Shared checks

- Add a comparison helper here only when it is pure, used by more than one package and independent of any package's code.
- Apply the same public entry contracts to source before emission and emitted declarations afterward. Reject any public name whose declaration is unpublished.

## Predicate policy

Change a contract clause only on the user's order. Correct a statement to match the source as the [contracts](../../../../packages/compiler/.agents/skills/contracts/SKILL.md#statements) say, and never weaken it to pass.

Write each statement in a `predicate/` document from the function's own implementation. Copy or generate none, add no `@evidenceExclude`, and move or delete it with its function. After changing a function or helper, review the statement of every public function that reaches it.
