# Testing

## Type checking

Use one `pnpm test:types:watch` process for all local type checking. It checks the test program without emitting files.

Never leave the checkout uncompilable. Commit a file only after a watch cycle that started after its last edit reports no error in it.

Report files outside the watched test program as unchecked.

## Tests

### Scope

Use a pure unit test for each independently verifiable contract. Call the smallest operation that owns the behavior. Exercise public contracts through the package entry point and import package-private operations by relative path. Supply prepared inputs to test a composition's decisions and exercise each part directly.

Keep cases independent and repeatable. Use the fewest cases that distinguish outcomes, boundaries, refusals and regressions. Group equivalent variants in a table. Keep each assertion that catches a distinct defect.

Keep in-memory compositions with the package that owns the result. Put package-owned checks that require a filesystem, browser, subprocess or native runtime in `packages/<owner>/test/integration/`. Put cross-package journeys without a single owner, including packed SDK acceptance, in `integration/`. Run installation, rendering and end-to-end checks separately from unit checks. [Testing checklist](../contracts/development/testing.md)

### Cases

Put each unit case beside its source as `test_<scenario>.test.ts`, or use `.test.tsx` for JSX. Export one scenario function named `test_<scenario>` that returns `void` or `Promise<void>`. Preserve that ID when moving a case. Open its doc comment with the behavior it verifies, then a numbered `Scenarios:` list.

Include `*.types.test.ts` in the no-emit test program and exclude them from runtime discovery. Exclude test files from production builds, package exports and published files.

### Fixtures

Build unit test inputs in memory from typed declarations and deterministic builders. Define expected results in typed source independently of the code under test. Type checking then flags fixtures that no longer match the contract.

Reduce a recorded failure to the smallest input that still reproduces it. For tests of file I/O, create the files from typed values within the test.

### Assertions

Use direct assertions. Use `node:assert/strict` where the test can import Node. Observe the owning operation's result or its own output. Pass inputs through the operation's interfaces and leave globals and foreign methods intact.

Compare floating-point results within a stated tolerance, never by deep equality.

### Performance

Before changing performance, state the suspected cause, the work the change should save and the expected time savings. Measure before and after with the same inputs, sampling workload and host conditions.

Measure one-time preparation separately from pose sampling and rendering. Count preparation calls across repeated and out-of-order reads. Verify time-sampled results against the same contact, tolerance and refusal criteria on both revisions.

### Running

Reproduce the defect at the owning entry point. For added or changed regression tests, record the failure on the unrepaired code as described in [Repair](repair.md#the-fix).

Run only affected cases locally and bundle them once in one esbuild invocation.

```powershell
pnpm test:esbuild --include x y z
```

Each term selects every case whose ID contains it. Use `handling_shared_carton` for a case or `sport_aquatic_` for a family. Record the case IDs, the behavior exercised and the results.

Use `AUTOMOVIE_TEST_PROFILE=1` for per-case CPU, garbage-collection and hot-function timing. Run the full suite in CI. Use CI's native runner for cases that rely on source-relative filenames or computed imports. When type checking fails, CI still runs the esbuild fallback and keeps the check failed.

## Visual changes

Verify a render, viewer or capture change under [visual debugging](../visual-debugging/SKILL.md).

## Scaffold distribution

Check the files, substitutions and shared skills a new project receives. The installer includes untracked scaffold files.

For installation changes, verify the installed entry point and run `lint`, `evidence` and `test` in a generated project when the task permits.

Preserve local choices, contracts and repairs when updating an existing production.
