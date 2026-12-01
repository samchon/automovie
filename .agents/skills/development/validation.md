# Validation

## Type checking

Read type errors from the type-check watch, `pnpm test:types:watch`, which covers the test program and emits nothing. Start it only when none is running, and share the log of its completed cycles.

Never leave the checkout uncompilable. Commit a file only after a watch cycle that started after its last edit reports no error in it.

Report files outside the test program as unchecked unless authorized to check them separately.

## Verification rounds

Collect one complete round, the finished watch cycle, tests, renders and logs, before fixing its findings. Fix the whole group by cause, then run the checks once. A failure that run reveals opens the next round.

Batch export changes with their readers. Check uses and collisions before editing. Pause dependent tests and captures until the batch is complete.

## Tests

Start with the smallest case that fails. Locally, run only the cases the change affects, all in one invocation so they compile once:

```powershell
pnpm test:esbuild --include x y z
```

Each term selects every case whose name contains it, such as `handling_shared_carton` for one case or `sport_aquatic_` for the aquatic family.

Never run the full suite locally; CI runs it.

## Visual changes

Verify a render, viewer or capture change under [visual debugging](../visual-debugging/SKILL.md).

## Scaffold distribution

Check the files, substitutions and shared skills a new project receives. The installer includes untracked scaffold files.

For installation changes, verify the installed entry point and run `lint`, `evidence` and `test` in a generated project when the task permits.

Preserve local choices, contracts and repairs when updating an existing production.
