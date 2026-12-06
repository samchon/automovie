# Testing

## Type checking

Use one `pnpm test:types:watch` process for all local type checking. It checks the test program without emitting files and writes its output to the root `type.watch.log`, which git ignores.

Start the watch once as a detached process that outlives every agent turn. Each agent reads `type.watch.log` itself. Nobody runs a second checker, relays results or waits for a broadcast.

Never leave the checkout uncompilable. Commit a file only after a watch cycle that started after its last edit reports no error in it.

Report files outside the watched test program as unchecked.

## Unit tests

Give each function under a package's `src/internal`, exported or not, its own unit suite. Skip only a function without logic of its own, such as a re-export, and record the skip with its reason.

Write no unit test for a public facade, wrapper or public template. The suites of the internal functions it calls verify it.

Derive each expectation independently of the code under test:

- a value computed by hand or from a closed form;
- an invariant or conservation law the function must keep;
- each boundary, refusal and regression the function owns;
- an inverse round trip;
- the result of the open-source implementation the function ports.

Write no case that repeats a fixture, constant or data shape, asserts a type or an existence, or checks only that a call delegates.

Put each suite beside its source as `<owner>.test.ts`. Use `node:test` with `describe` and `test`, and `node:assert/strict`. Where a package forbids direct `node:` imports, import both from `tooling/test-runner/src/support/unit.ts`.

Build inputs in memory from typed declarations and deterministic builders. Keep a fixture that several suites share in `tooling/test-runner/src/support/<package>/`. Compare floating-point results within a stated tolerance. Keep cases independent, and group equivalent variants in a table.

Give each package a `test` script that runs its suites. Include `*.types.test.ts` in the no-emit test program and exclude them from runtime discovery. Exclude test files from production emission, package exports and published files.

## Migration

Move the legacy suites from `tooling/test-runner/src/features/` into their owning packages in bulk first. Then write the unit suites above for every internal function of the package. Delete a moved legacy case once a unit suite detects the same defect. Record each old ID in the pull request with its new suite, or with the removal reason and the check that preserves the behavior.

## Other checks

| Read | For |
| --- | --- |
| [Work-count guards](testing/work-counts.md) | Guard an optimization or a prepared value |
| [Integration checks](testing/integration.md) | Check a real host, installed SDK or package wiring |
| [Running](testing/running.md) | Select and run tests locally or in CI |

## Visual changes

Verify a render, viewer or capture change under [visual debugging](../visual-debugging/SKILL.md).

## Scaffold distribution

Check the files, substitutions and shared skills a new project receives. The installer includes untracked scaffold files.

For installation changes, verify the installed entry point and run `lint`, `evidence` and `test` in a generated project when the task permits.

Preserve local choices, contracts and repairs when updating an existing production.
