# Validation

## Type checking

Read type errors from the type-check watch, `pnpm test:types:watch`. It runs `ttsc --watch` over the entire test program and emits no files.

Start the watch only when none is running. Whoever starts it shares the log of its completed cycles.

Report files outside the test program as unchecked unless authorized to check them separately.

## Verification rounds

Collect one complete round, the finished watch cycle, tests, renders and logs, before fixing its findings by cause.

Batch export changes with their readers. Check uses and collisions before editing. Pause dependent tests and captures until the batch is complete.

## Tests

Follow task-specific test restrictions and any verification they require. Where tests are allowed, start with a narrow failing case.

Locally, run only the cases the change affects, as a partial experiment. Select them all in one invocation so they compile once:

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

## Formatting

Before merging, run `pnpm exec prettier --write <changed-files>` once on your changed files that match the repository's `format` patterns.
