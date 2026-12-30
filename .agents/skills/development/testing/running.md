# Running and checking

Use these procedures in the [verification round](../workflow.md#rounds). Apply the [development host limits](../../optimization/measurement.md#find-the-cause) to benchmarks, profiles and timing, including in a harness.

## Type checking

During verification, reuse one shared `pnpm tsc --watch` in `test/` per checkout. Start or resume a task-owned watch only as coordinator or solo developer. Never use `ttsc` for the watch. Write no log file in the checkout.

As its owner, suspend or stop the task's watch when verification ends, before resuming edits. Leave other tasks' processes running.

Leave one-shot compiler checks and builds to CI. Read lint diagnostics and `website/` type checks there.

Verify the checkout path. Read the active watch's output for a completed pass begun after the last relevant edit. Attribute it to a commit only if no uncommitted change affects its files. Use CI for pushed heads.

Check separately what the [test program](../../../../test/tsconfig.json) does not reach, such as unimported package modules, CLI binaries, checkout tools and Markdown examples, and report what stays unchecked.

## Local runs

Select affected Vitest cases by both file path and `-t`. Pass `--maxWorkers=1` and stop within 45 seconds. Leave long cases and full suites to CI.

Allow at most four simultaneous Vitest runs on the host, each in a different package. Check live processes before each start.

For team runs, share one run lock per host.

- As coordinator, send every runner the same lock name and the exact steps to acquire and release it before team runs begin.
- Acquire the lock before checking capacity. Release it immediately if the run cannot start or as soon as the process exits, including on timeout.
- Report a missing or unusable lock to the coordinator. Never bypass the lock. Continue independent work while it is unavailable.

Report test cases, behaviors and results. Include them in the pull request when authorized. For each tolerance change, give the old and new limits and justify the change. Claim preservation only for tested cases.

Keep verification checklists and proof notes out of code, tests and documentation except for required [evidence records](../../../../config/.agents/skills/tooling/evidence.md).

## Judging on HEAD

Pin HEAD or the revision being bisected as the common base for [comparisons](../../optimization/measurement.md#judge-the-change). Define the candidate by the whole assignment across all owners, including required dependencies and consumer migrations. For [regressions](../repair.md#verification), run the same tests on the unrepaired baseline and the candidate without replacing checkout files.

Before each run, inventory staged, unstaged and untracked changes, including additions, renames, deletions and relevant files ignored by Git. Isolate each version's changes, even within a shared file. Exclude unrelated edits regardless of author. Hold the selected changes fixed throughout the comparison.

Bundle the [harness](../tooling.md#tooling) with esbuild and the plugins of [workspaceSourcePlugins.mts](../../../../test/src/internal/workspaceSourcePlugins.mts). Register a plugin ahead of the workspace plugins to resolve and load files from the pinned base plus the selected changes. Keep absent paths invisible to resolution, including unrelated new files and files deleted in that version.

## CI

Claim passing CI only for the exact revision checked, with no path filter skipping the check and every workflow job passing. Apply the [proof revision rules](../../../../config/.agents/skills/tooling/evidence.md#proof-revision) to evidence recorded on a later revision. Dispatch missing checks only with authorization.

Verify the website through a pull request. Never dispatch `website.yml` for verification. Dispatch it manually from any branch only when authorized to replace `gh-pages`.
