# Running and checking

## Type checking

Reuse this checkout's single shared `pnpm tsc --watch` in `test/` for local package and test types, never `ttsc`. If absent, start `pnpm test:types:watch` at the root. Read lint diagnostics from CI. Leave one-shot compiler checks and builds to CI except for `website/`, which the watch excludes.

Verify the checkout and log path. Read the active watch's output for a completed pass begun after the last relevant edit. It covers a commit only if no uncommitted change affects its files. Use CI for pushed heads.

Check separately what the [test program](../../../../test/tsconfig.json) does not reach, such as unimported package modules, CLI binaries, checkout tools and Markdown examples, and report what stays unchecked.

## Local runs

Select affected Vitest cases by both file path and `-t`. Pass `--maxWorkers=1` and stop within 45 seconds. Leave long cases and full suites to CI.

Allow at most four simultaneous Vitest runs on the host, each in a different package. Check live processes before each start. On a team, take the shared run lock and release it as soon as the process exits, including on timeout.

Record cases, behaviors and results in the pull request or commit message. Never put verification checklists or proof notes in code, tests or documentation. Claim preservation only for tested cases.

## Judging on HEAD

Build each version under [measurement](../../optimization/measurement.md#judge-the-change) from HEAD or the revision being bisected. Include baselines and regressions reproduced before a [fix](../repair.md#verification).

Bundle the [harness](../tooling.md#tooling) with esbuild and the plugins of [workspaceSourcePlugins.mts](../../../../test/src/internal/workspaceSourcePlugins.mts). Before those plugins, register one that loads every modified or deleted file outside your own from the judged revision. List these files afresh before each run.

## CI

Rely on CI only for the candidate revision, with no path filter skipping the check and every workflow job passing. Dispatch missing checks only with authorization. Never dispatch `website.yml` for verification. Successful manual runs from any branch replace `gh-pages`. Verify through a pull request.
