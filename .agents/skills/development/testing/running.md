# Running

## Local runs

Run affected [unit tests](unit.md) with `pnpm test <path>` or `pnpm test -t <name>` in the package, or `pnpm --filter <pkg> test <path>` at the root. Run a separated in-package suite, such as `test:cases` or `test:e2e`, with `pnpm --filter <pkg> <script> -t <name>`. Reserve for CI every run without a path or `-t` filter, every workspace host scenario and every installed SDK check.

- Pass `--maxWorkers=1` to every Vitest run.
- Run at most one Vitest process per package at a time across all agents in the checkout, and check for a running one before starting.

Record the selected cases, the behavior they exercise and the results in the change's pull request or commit message. Claim preserved behavior only for those cases.

## Judging on HEAD

Build every version you judge as [measurement](../../optimization/measurement.md#judge-the-change) builds its versions, with HEAD as the committed revision. That includes a regression reproduced before its [fix](../repair.md#verification), a baseline and a bisection step.

- Bundle the [harness](../tooling.md#tooling) with esbuild, with `resolveDir` inside the repository.
- Reuse `workspaceSourcePlugins` from [workspaceSourcePlugins.mts](../../../../test/src/internal/workspaceSourcePlugins.mts) to resolve workspace sources.
- Register an `onLoad` plugin before them that returns `git show HEAD:<path>` for every modified file outside your own. Take the list from `git diff --name-only HEAD` before each run.
- Resolve a file that another owner deleted on disk from HEAD through an `onResolve` fallback.
- Bisect by returning `<revision>:<path>` contents from the same plugin.
- Capture the harness's standard error with its result.

## CI

Check path filters and the candidate revision. Check every job of a workflow. Dispatch a missing check only with authorization. Never dispatch `website.yml` for verification: its successful manual runs from any branch replace `gh-pages`. Verify the site through a pull request.

| Workflow | Checks |
| --- | --- |
| [build.yml](../../../../.github/workflows/build.yml) | Package builds with their correctness lint rules |
| [test-build.yml](../../../../.github/workflows/test-build.yml) | Types and [lint](../../../../test/lint.config.ts) of the test program, SDK roots and workspace source imports |
| [evidence.yml](../../../../.github/workflows/evidence.yml) | The contract statement of every function that a package's `evidence.config.ts` selects |
| [test-run.yml](../../../../.github/workflows/test-run.yml) | Workspace unit suites and the reference-hand grip check. Its `cases` job, for the `test:cases` suites, is switched off, so report those suites as not run in CI. |
| [e2e.yml](../../../../.github/workflows/e2e.yml) | `recipients`: the native export scenario in Blender and Godot. `host`: the other workspace scenarios, the Human `test:e2e` suite, published SDK declarations and the [installed SDK](../../../../scripts/e2e-template.ts). |
| [motion-profile.yml](../../../../.github/workflows/motion-profile.yml) | `profile`: the cost of motion trials and scene takes. `report`: coverage, slow work and, on a pull request, each case against the branch's previous report. |
| [website.yml](../../../../.github/workflows/website.yml) | Site types and export, the gallery bake, browser smoke tests, scene checks and site unit tests |

For a host regression, compare the same scenario in CI before and after repair. For a new scenario, use an authorized revision containing the test before the fix. Record both runs and identify any missing evidence.
