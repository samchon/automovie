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
- Honor longer finite timeouts declared by tests and suite hooks.
- Stop the file when total elapsed time reaches `FILE_LIMIT_MS`, even during an extended step.
- Mark a stopped file or step `not finished`. Fail the run and continue with the remaining files.

## Verification

Verify runner changes in the [whole mission's verification round](../../../../.agents/skills/development/workflow.md#rounds). Follow the [local run limits](../../../../.agents/skills/development/testing/running.md#local-runs) and run full suites in CI.

During test authoring, prepare a [fixture](../../../../.agents/skills/development/testing/unit.md#suites) with two versions of a workspace source used by the same suite. In CI, run the unchanged suite twice with the changed runner. Change only that source in the temporary workspace between runs. Check that the second run reflects the edit.

Run one suite for each requirement.

- Verify that an addon uses the same library instance as its caller.
- Check that a module replacement affects only its own file.
- Verify that a source locates files relative to its original directory.
