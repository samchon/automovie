# Testing

## Type checking

Read type errors from the type-check watch, `pnpm test:types:watch`, which covers the test program and emits nothing. Start it only when none is running.

Never leave the checkout uncompilable. Commit a file only after a watch cycle that started after its last edit reports no error in it.

Report files outside the test program as unchecked unless authorized to check them separately.

## Tests

### Scope

Use a pure unit test for each independently verifiable contract. Call the smallest public operation that owns the behavior. Supply prepared inputs to test a composition's decisions and exercise each part directly.

Keep cases independent and repeatable. Use the fewest cases that distinguish outcomes, boundaries, refusals and regressions. Group equivalent variants in a table. Keep each assertion that catches a distinct defect.

Use a focused integration check for a contract that requires components to interact. Use an end-to-end check when the contract requires the full workflow. Run installation, rendering and end-to-end checks separately from the unit suite. [Testing checklist](../contracts/development/testing.md)

### Cases

Open each case's doc comment with what it pins, then a numbered `Scenarios:` list.

### Fixtures

Build unit test inputs in memory from typed declarations and deterministic builders. Define expected results in typed source independently of the code under test. Type checking then flags fixtures that no longer match the contract.

Reduce a recorded failure to the smallest input that still reproduces it. For tests of file I/O, create the files from typed values within the test.

### Assertions

Observe through the product's public entry points or its own output, and never replace globals or foreign methods in a test.

Compare floating-point results within a stated tolerance, never by deep equality.

### Performance

Before changing performance, state the suspected cause, the work the change should save and the expected time savings. Measure before and after with the same inputs and host conditions.

Measure preparation latency separately from playback. Count preparation calls across repeated and out-of-order reads. Verify the contact, tolerance and refusal contracts that the preparation enforces.

### Running

Start with the smallest case that fails. Locally, run only the cases the change affects, all in one invocation so they compile once:

```powershell
pnpm test:esbuild --include x y z
```

Each term selects every case whose name contains it, such as `handling_shared_carton` for one case or `sport_aquatic_` for the aquatic family.

[Test runs](../../../test/AGENTS.md#runs) gives each runner's limits, the profiling switch and how CI runs the cases when the type check fails.

Never run the full suite locally; CI runs it.

## Visual changes

Verify a render, viewer or capture change under [visual debugging](../visual-debugging/SKILL.md).

## Scaffold distribution

Check the files, substitutions and shared skills a new project receives. The installer includes untracked scaffold files.

For installation changes, verify the installed entry point and run `lint`, `evidence` and `test` in a generated project when the task permits.

Preserve local choices, contracts and repairs when updating an existing production.
