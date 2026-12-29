# Running and checking

## Type checking

Reuse the coordinator's single shared `pnpm tsc --watch` in `test/` for this checkout. Never use `ttsc` for the watch. Write no log file in the checkout.

Leave one-shot compiler checks and builds to CI. Read lint diagnostics and `website/` type checks there.

Verify the checkout path. Read the active watch's output for a completed pass begun after the last relevant edit. It covers a commit only if no uncommitted change affects its files. Use CI for pushed heads.

Check separately what the [test program](../../../../test/tsconfig.json) does not reach, such as unimported package modules, CLI binaries, checkout tools and Markdown examples, and report what stays unchecked.

## Local runs

Select affected Vitest cases by both file path and `-t`. Pass `--maxWorkers=1` and stop within 45 seconds. Leave long cases and full suites to CI.

Allow at most four simultaneous Vitest runs on the host, each in a different package. Check live processes before each start. On a team, take the shared run lock and release it as soon as the process exits, including on timeout.

Record test cases, behaviors and results in the pull request or commit message. Claim preservation only for tested cases.

Keep verification checklists and proof notes out of code, tests and documentation except for required evidence records. These include Compiler JSDoc and external Markdown for Geometry, Kinematics and Physics.

## Judging on HEAD

Build each version under [measurement](../../optimization/measurement.md#judge-the-change) from HEAD or the revision being bisected. Include baselines and regressions reproduced before a [fix](../repair.md#verification).

Bundle the [harness](../tooling.md#tooling) with esbuild and the plugins of [workspaceSourcePlugins.mts](../../../../test/src/internal/workspaceSourcePlugins.mts). Before each run, list all modified or deleted files outside your changes. Register a plugin ahead of the workspace plugins to load those files from the judged revision.

## CI

Rely on CI only for the candidate revision, with no path filter skipping the check and every workflow job passing. Dispatch missing checks only with authorization.

Verify the website through a pull request. Never dispatch `website.yml` for verification. Successful manual runs from any branch replace `gh-pages`.
