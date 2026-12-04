# Testing

## Type checking

Use one `pnpm test:types:watch` process for all local type checking. It checks the test program without emitting files.

Never leave the checkout uncompilable. Commit a file only after a watch cycle that started after its last edit reports no error in it.

Report files outside the watched test program as unchecked.

## Tests

### Scope

Use a pure unit test for each independently verifiable contract. Call the smallest operation that owns the behavior. Exercise public contracts through the package entry point and import package-private operations by relative path. Supply prepared inputs to test a composition's decisions and exercise each part directly.

Keep cases independent and repeatable. Use the fewest cases that distinguish outcomes, boundaries, refusals and regressions. Group equivalent variants in a table. Keep each assertion that catches a distinct defect.

Keep in-memory compositions with the package that owns the result. Put checks that require a real host, cross-package interaction or installed SDK in the repository's `integration/` tree. Group those checks in owner or workflow subdirectories and run them separately from unit checks.

### Cases

Put each unit suite beside its source as `<Owner>.test.ts` or `<behavior>.test.ts`. Use `node:test` with `describe` to group related cases and `test` or `it` to register them. Name suites after their operation and cases after the behavior they verify.

Omit legacy `@evidence` tags, Evidence predicates, mandatory headers such as `Scenarios:`, and announcement boilerplate from new or reinterpreted unit tests. Use comments only for a non-obvious derivation of an independent expectation, a unit of measure or a fixture choice. Keep existing Evidence requirements for product declarations and for real integration checks that already use Evidence. [Contracts](../contracts/SKILL.md)

When migrating, identify the contract each legacy case observes and exercise it at the smallest owning operation. Combine equivalent cases when an independent surviving check detects the same defect. Preserve distinct outcomes, boundaries and refusals. Record each old ID in the migration verification or pull request. Give its new suite and title, or give the removal reason and the independent check that preserves the behavior.

Include `*.types.test.ts` in the no-emit test program and exclude them from runtime discovery. Exclude test files and fixtures from production emission, package exports and published files.

### Fixtures

Build unit test inputs in memory from typed declarations and deterministic builders. Define expected results in typed source independently of the code under test. Type checking then flags fixtures that no longer match the contract.

Reduce a recorded failure to the smallest input that still reproduces it. For tests of file I/O, create the files from typed values within the test.

Keep shared fixtures and adapters under repository test tooling. Keep host-specific fixtures with their integration checks.

### Assertions

Use `node:assert/strict` for assertions. Where a package forbids direct `node:` imports, import the test functions and strict assertions from `tooling/test-runner/src/support/unit.ts`.

Observe the owning operation's result or its own output. Pass inputs through the operation's interfaces and leave globals and foreign methods intact. Compare floating-point results within a stated tolerance.

### Performance

Before changing performance, state the suspected cause, the work the change should save and the expected time savings. Measure before and after with the same inputs, sampling workload and host conditions.

Measure one-time preparation separately from pose sampling and rendering. Count preparation calls across repeated and out-of-order reads. Verify time-sampled results against the same contact, tolerance and refusal criteria on both revisions.

### Running

Reproduce the defect at the owning entry point. For added or changed regression tests, record the failure on the unrepaired code as described in [Repair](repair.md#the-fix).

Run only affected cases locally from PowerShell. Select unit files or test names with `pnpm test:unit`. Use Node's built-in TypeScript support when it can load the suite. Use the existing esbuild path when the suite needs additional transformation or module resolution.

During migration, select affected legacy or central integration scenarios with `pnpm test:esbuild --include <terms>`. Each term matches a substring of the legacy ID. Record the selected cases, the behavior exercised and the results.

Run the full suite in CI. Use CI's native scenario runner for cases that rely on source-relative filenames or computed imports. When type checking fails, CI still runs the esbuild fallback and keeps the check failed. Use `AUTOMOVIE_TEST_PROFILE=1` to profile CPU time, garbage collection and hot functions in scenario runs.

## Visual changes

Verify a render, viewer or capture change under [visual debugging](../visual-debugging/SKILL.md).

## Scaffold distribution

Check the files, substitutions and shared skills a new project receives. The installer includes untracked scaffold files.

For installation changes, verify the installed entry point and run `lint`, `evidence` and `test` in a generated project when the task permits.

Preserve local choices, contracts and repairs when updating an existing production.
