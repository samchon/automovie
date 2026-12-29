# Vitest runner

## Module loading

- Build from current sources on every run. Disable `fsModuleCache` because an unchanged test file can reuse a bundle with outdated imports.
- Share one instance of each bundled module across test files in a worker.
- Isolate module replacements to the file that requests them.
- Let Node load installed packages so addons share the same library instance.
- Declare each installed dependency in the importing package's manifest.
- Give each run its own output folder. Remove another run's folder only after its process exits.

## Time limits

When `UNIT_LEDGER` names a directory, enforce limits outside the worker. A blocked worker cannot run its timers.

- Enforce a separate step limit for loading, each suite's hooks and each test.
- Honor longer finite timeouts declared by tests and suite hooks.
- Stop the file when total elapsed time reaches `FILE_LIMIT_MS`, even during an extended step.
- Mark a stopped file or step `not finished`. Fail the run and continue with the remaining files.

## Verification

After a runner change, run an unchanged suite before and after editing a workspace source it uses. Check that the second run reflects the edit.

Run one suite for each case.

- An addon uses the same library instance as its caller.
- A module replacement affects only its own file.
- A source locates files relative to its original directory.
