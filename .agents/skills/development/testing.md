# Testing

## Type checking

Read type errors from the type-check watch, `pnpm test:types:watch`, which covers the test program and emits nothing. Start it only when none is running.

Never leave the checkout uncompilable. Commit a file only after a watch cycle that started after its last edit reports no error in it.

Report files outside the test program as unchecked unless authorized to check them separately.

## Tests

### Cases

Open each case's doc comment with what it pins, then a numbered `Scenarios:` list.

### Assertions

Observe through the product's public entry points or its own output, and never replace globals or foreign methods in a test.

Compare floating-point results within a stated tolerance, never by deep equality.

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
