# Validation

## Type checking

Read type errors from `pnpm test:types:watch`, the test program's no-emit watch, which checks its entire program. Start it only when none is running; its owner shares the log of completed cycles.

Report files outside that program as unchecked unless authorized to check them separately.

## Verification rounds

Collect one complete round, the finished watch cycle, tests, renders and logs, before fixing its findings by cause.

Batch export changes with their readers. Check uses and collisions before editing. Pause dependent tests and captures until the batch is complete.

## Tests

Follow task-specific test restrictions and any verification they require. Where tests are allowed, start with a narrow failing case and [run the affected cases](testing.md#running); leave full suites to CI.

## Visual changes

Verify a render, viewer or capture change under [visual debugging](../visual-debugging/SKILL.md).

## Scaffold distribution

Check the files, substitutions and shared skills a new project receives. The installer includes untracked scaffold files.

For installation changes, verify the installed entry point and run `lint`, `evidence` and `test` in a generated project when the task permits.

Preserve local choices, contracts and repairs when updating an existing production.

## Formatting

Before merging, run `pnpm exec prettier --write <changed-files>` once on your changed files that match the repository's `format` patterns.
