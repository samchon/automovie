# Running

## Local runs

Run affected [unit tests](unit.md) with `pnpm test <path>` or `pnpm test -t <name>` in the package, or `pnpm --filter <pkg> test <path>` at the root. Run a separated in-package suite, such as `test:cases` or `test:e2e`, with `pnpm --filter <pkg> <script> -t <name>`. Reserve for CI every run without a path or `-t` filter, every workspace host scenario and every installed SDK check.

- Pass `--maxWorkers=1` to every Vitest run.
- Run at most one Vitest process per package at a time across all agents in the checkout, and check for a running one before starting.

Record the selected cases, the behavior they exercise and the results where the change records its verification, such as its pull request or commit message. Claim preserved behavior only for those cases.

## Judging on HEAD

Build every version you judge as [measurement](../../optimization/measurement.md#judge-the-change) builds its versions, with HEAD as the committed revision, including a regression reproduced before its [fix](../repair.md#verification), a baseline and a bisection step.

- Bundle the [harness](../convention.md#tooling) with esbuild, with `resolveDir` inside the repository.
- Reuse `workspaceSourcePlugins` from [workspaceSourcePlugins.mts](../../../../test/src/internal/workspaceSourcePlugins.mts) to resolve workspace sources.
- Register an `onLoad` plugin before them that returns `git show HEAD:<path>` for every modified file outside your own. Take the list from `git diff --name-only HEAD` before each run.
- Resolve a file that another owner deleted on disk from HEAD through an `onResolve` fallback.
- Bisect by returning `<revision>:<path>` contents from the same plugin.
- Capture the harness's standard error with its result.

## CI

Check path filters and the candidate revision. Check every job of a workflow. Dispatch a missing check only with authorization. Never dispatch `website.yml` for verification: its successful manual runs from any branch replace `gh-pages`. Verify the site through a pull request.

| Workflow | Checks |
| --- | --- |
| [build.yml](../../../../.github/workflows/build.yml) | Compiles workspace packages with their correctness lint rules. |
| [test-build.yml](../../../../.github/workflows/test-build.yml) | Type-checks the test program with its [lint configuration](../../../../test/lint.config.ts) and checks SDK roots and workspace source imports. |
| [evidence.yml](../../../../.github/workflows/evidence.yml) | Checks that every public function of `archetypes` and `motions` answers its contract in a [predicate statement](../../../../config/src/evidence/README.md). |
| [test-run.yml](../../../../.github/workflows/test-run.yml) | `unit` runs the workspace unit suites and the reference-hand grip check. `cases` runs the `test:cases` suites: motion feature cases and gallery full-scene simulations. |
| [e2e.yml](../../../../.github/workflows/e2e.yml) | `recipients` runs the native export scenario in Blender and Godot. `host` runs the remaining workspace scenarios and the Human `test:e2e` suite, checks Human preparation and published SDK declarations, and tests the [installed SDK](../../../../experimental/e2e-template.ts). |
| [motion-profile.yml](../../../../.github/workflows/motion-profile.yml) | `profile` measures motion trials and scene takes. `report` checks coverage and slow work and, on a pull request, compares each case with the branch's previous report. |
| [website.yml](../../../../.github/workflows/website.yml) | Type-checks and exports the site, bakes the gallery and runs browser smoke tests, scene checks and site unit tests. |

For a host regression, compare the same scenario in CI before and after repair. For a new scenario, use an authorized revision containing the test before the fix. Record both runs and identify any missing evidence.
