# Running

Reproduce a defect at its owning entry point. For an added or changed regression test, record its failure on the unrepaired code as [repair](../repair.md#the-fix) describes.

## Local runs

Run only the affected cases, from PowerShell. Targeted local unit runs may run concurrently. Run full suites only in CI.

| Cases | Command |
| --- | --- |
| Package unit tests | `pnpm test <path>` or `pnpm test -t <name>` from the package, or `pnpm --filter <pkg> test <path>` from the root |
| Workspace host E2E scenarios | `pnpm test --include <terms>` from `test/`, or `pnpm --filter @automovie/test test --include <terms>` from the root |

The [host runner](../../../../test/src/index.ts) filters scenario names by substring. Use `--exclude <terms>` to remove matches. An empty selection or a selected file whose matching function never runs fails the check.

Record the selected cases, the behavior they exercise and the results.

## CI

| Workflow | Checks |
| --- | --- |
| `build.yml` | Builds, type-checks and lints the packages |
| `test-build.yml` | Type-checks and lints the test program from package source |
| [test-run.yml](../../../../.github/workflows/test-run.yml) | Runs `pnpm test:unit` and calls the workspace host job in `e2e.yml`. The `test` check requires both to pass. |
| [e2e.yml](../../../../.github/workflows/e2e.yml) | Runs workspace host scenarios with `pnpm test` from the root when called. Its separate template job installs and builds a scaffolded production and runs the SDK cases there. Manual dispatch runs both jobs. |
| `website.yml` | Type-checks, bakes, smoke-tests and scene-checks `website` and `gallery` |

`pnpm test:unit` runs `pnpm -r --no-bail --no-sort test` across `config`, `packages/**` and `gallery`, excluding `test/` and `website/`. Each package runs Vitest with its own configuration. Every package reports its verdict even if a dependency fails. Any failure fails the job.
