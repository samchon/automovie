# Vitest runner

## Module loading

- Build from current sources on every run. Disable `fsModuleCache`.
- Share one instance of each bundled module across test files in a worker.
- Isolate module replacements to the file that requests them.
- Let Node load installed packages. Require addons and their callers to share the same library instance.
- Declare each installed dependency in the importing package's manifest.
- Give each run its own output folder. Remove another run's folder only after its process exits.

## Time limits

When `UNIT_LEDGER` names a directory, enforce limits outside the worker.

- Enforce a separate step limit for loading, each suite's hooks and each test.
- Honor longer finite timeouts declared by tests, suite hooks or package configuration.
- Stop the file when total elapsed time reaches `FILE_LIMIT_MS`, even during an extended step.
- Mark a stopped file or step `not finished`. Fail the run and continue with the remaining files.

## Verification

During test authoring, add a [fixture](../../../../.agents/skills/development/testing/unit.md#suites) test running an unchanged suite twice with the changed runner while editing only a workspace source it uses between runs, and verify that the second run reflects the edit.

In [verification](../../../../.agents/skills/development/workflow.md#rounds), run one suite each under [local runs](../../../../.agents/skills/development/testing/running.md#local-runs) and full suites in CI for: an addon sharing its caller's library instance, file-scoped module replacement, and file lookup relative to a source's original directory.
