---
name: development-testing
description: Type-checks, writes and runs AutoMovie tests and checks.
---

# Testing

Write package tests under [unit tests](unit.md), and verify a render, viewer or capture change under [visual debugging](../../visual-debugging/SKILL.md).

## Type checking

For local package and test type checks, reuse this checkout's one test ttsc watch, or start `pnpm test:types:watch` at the root if none is running. The test ttsc watch excludes `website/`. Outside `website/`, check types with one-shot compiler checks or builds only in CI.

Prioritize type errors in each repair batch. Read `type.watch.log` for a completed pass that began after the last relevant edit. Match its inputs to the reported revision, including uncommitted changes. The watch checks the working tree, so its pass covers a commit only when no other uncommitted change reaches the committed files. Take type evidence for a pushed head from CI.

The [test program](../../../../test/tsconfig.json) reaches only its roots and their imports. Check executable entries, such as CLI binaries, separately and report every uncovered file, including checkout tools and Markdown examples.

## Local runs

Run only the affected tests, always with a path or a `-t` filter. Reserve for CI every unfiltered run, every workspace host scenario and every installed SDK check.

- Pass `--maxWorkers=1` to every Vitest run.
- Run at most one Vitest process per package at a time across all agents in the checkout, and check for a running one before starting.

Record the selected cases, the behavior they exercise and the results in the change's pull request or commit message. Claim preserved behavior only for those cases.

## Judging on HEAD

Build every version you judge as [measurement](../../optimization/measurement.md#judge-the-change) builds its versions, with HEAD as the committed revision. That includes a regression reproduced before its [fix](../repair.md#verification), a baseline and a bisection step.

Bundle the [harness](../tooling.md#tooling) with esbuild and the plugins of [workspaceSourcePlugins.mts](../../../../test/src/internal/workspaceSourcePlugins.mts). Ahead of them, load the committed contents of every modified or deleted file outside your own, listed afresh before each run. Bisect by loading another revision's contents the same way.

## CI

Check the path filters, the candidate revision and every job of a workflow. Dispatch a missing check only with authorization. Never dispatch `website.yml` for verification: its successful manual runs from any branch replace `gh-pages`. Verify the site through a pull request.

For a host regression, compare the same scenario in CI before and after repair. For a new scenario, use an authorized revision containing the test before the fix. Record both runs and identify any missing evidence.

## E2E tests

Write a workspace host scenario only to exercise a real browser, GPU, encoder, CLI process, server or other external process. Write an installed SDK case only for behavior that needs installation or published exports, and run it against the installed packages.

Use one scenario per distinct host or installation contract. Cover the underlying logic in the owning package's [unit suite](unit.md).
