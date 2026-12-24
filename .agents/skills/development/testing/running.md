# Running and checking

## Type checking

For local package and test type checks, reuse this checkout's one test ttsc watch, or start `pnpm test:types:watch` at the root if none is running. Leave one-shot compiler checks and builds to CI, except for `website/`, which the watch excludes.

Read `type.watch.log` for a completed pass that began after the last relevant edit. The watch checks the working tree, so its pass covers a commit only when no other uncommitted change reaches the committed files. Take type evidence for a pushed head from CI.

Check separately what the [test program](../../../../test/tsconfig.json) does not reach, such as CLI binaries, checkout tools and Markdown examples, and report what stays unchecked.

## Local runs

Run only the affected tests, always with a path or a `-t` filter. Reserve for CI every unfiltered run, every workspace host scenario and every installed SDK check. Pass `--maxWorkers=1` to Vitest. Run at most one Vitest process per package across all agents in the checkout, and check for a running one before starting.

Record the selected cases, the behavior they exercise and the results in the change's pull request or commit message, never as checklists or proof notes in code, tests or documentation. Claim preserved behavior only for those cases.

## Judging on HEAD

Build every version you judge as [measurement](../../optimization/measurement.md#judge-the-change) builds its versions, from HEAD or, in a bisection, from the revision under test. This covers a baseline and a regression reproduced before its [fix](../repair.md#verification).

Bundle the [harness](../tooling.md#tooling) with esbuild and the plugins of [workspaceSourcePlugins.mts](../../../../test/src/internal/workspaceSourcePlugins.mts). Before those plugins, register one that loads every modified or deleted file outside your own from the judged revision. List these files afresh before each run.

## CI

Before relying on a CI result, check that it ran on the candidate revision, that no path filter skipped it and that every job of the workflow passed. Dispatch a missing check only with authorization. Never dispatch `website.yml` for verification: its successful manual runs from any branch replace `gh-pages`. Verify the site through a pull request.

For a host regression, compare the same scenario in CI before and after repair. For a new scenario, use an authorized revision containing the test before the fix. Record both runs.
