# Running

## Local runs

Run affected [unit tests](unit.md) with `pnpm test <path>` or `pnpm test -t <name>` in the package, or `pnpm --filter <pkg> test <path>` at the root. Run a separated in-package suite with `pnpm --filter <pkg> test:cases -t <name>` or `pnpm --filter @automovie/human test:e2e -t <name>`. Reserve for CI every run without a path or `-t` filter, every workspace host scenario and every installed SDK check.

- Pass `--maxWorkers=1` to every Vitest run.
- Run at most one Vitest process per package at a time across all agents in the checkout, and check for a running one before starting.

Record the selected cases, the behavior they exercise and the results in the change's [verification](../../pull-request/SKILL.md#body).

## Judging on HEAD

Build every version you judge as [measurement](../../optimization/measurement.md#judge-the-change) builds its versions, with HEAD as the committed revision, including a regression reproduced before its [fix](../repair.md#verification), a baseline and a bisection step.

- Bundle the [harness](../convention.md#tooling) with esbuild, with `resolveDir` inside the repository.
- Reuse `workspaceSourcePlugins` from [workspaceSourcePlugins.mts](../../../../test/src/internal/workspaceSourcePlugins.mts) to resolve workspace sources.
- Register an `onLoad` plugin before them that returns `git show HEAD:<path>` for every modified file outside your own. Take the list from `git diff --name-only HEAD` before each run.
- Resolve a file that another owner deleted on disk from HEAD through an `onResolve` fallback.
- Bisect by returning `<revision>:<path>` contents from the same plugin.
- Capture the harness's standard error with its result.

## CI

Check path filters and the candidate revision. Check every job of a workflow. Dispatch a missing check only with authorization and on a branch where it is safe. Verify the site through a pull request. Never dispatch `website.yml` for verification. Successful manual runs from any branch and matching pushes to `master` replace `gh-pages`.

| Workflow | Checks |
| --- | --- |
| [build.yml](../../../../.github/workflows/build.yml) | Compiles workspace packages with their correctness lint rules. |
| [test-build.yml](../../../../.github/workflows/test-build.yml) | Type-checks the test program with its [lint configuration](../../../../test/lint.config.ts) and checks SDK roots and workspace source imports |
| [test-run.yml](../../../../.github/workflows/test-run.yml) | The `unit` matrix runs the `human`, `motions`, `archetypes` and remaining workspace unit suites, checks grip contact on the reference hands with `node:grip`, ranks motion test durations and uploads `motion-test-profile`. The `cases` job plays the motion feature cases and gallery full-scene simulations in 16 shards (`test:cases`). |
| [e2e.yml](../../../../.github/workflows/e2e.yml) | `recipients` runs `test_e2e_export_native` with hash-verified Blender and Godot downloads. `host` runs the remaining workspace scenarios, including browser export, checks skin preparation, archives and `verifyHumanPreparation.mts`, builds packages, checks published SDK declarations and tests the [installed SDK](../../../../experimental/e2e-template.ts). |
| [motion-profile.yml](../../../../.github/workflows/motion-profile.yml) | The `profile` job measures trials and scene takes across 16 shards. The separate `report` job checks coverage and slow work. On a pull request, it also compares each case with the branch's previous report when one exists. |
| [website.yml](../../../../.github/workflows/website.yml) | Type-checks and exports the site, bakes the gallery and runs browser smoke tests, scene checks and site unit tests |

For a host regression, compare the same scenario in CI before and after repair. For a new scenario, use an authorized revision containing the test before the fix. Record both runs and identify any missing evidence.
