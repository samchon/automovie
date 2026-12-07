# Running

Reproduce a defect at its owning entry point. For an added or changed regression test, record its failure on the unrepaired code as [repair](../repair.md#the-fix) describes.

## Local runs

Run only the affected cases, from PowerShell. Run the full suite only in CI.

| Cases | Command |
| --- | --- |
| One package's unit suites | `pnpm test`, `pnpm test <path>`, or `pnpm test -t <name>` from the package |
| All workspace unit suites | `pnpm test:unit` from the root (`pnpm -r test` across packages) |
| Integration checks | `pnpm --filter @automovie/test test src/integration/<workflow>` or `pnpm test <path>` from `test/` |
| Legacy scenarios | `pnpm test:esbuild --include <terms>` |
| Source-path legacy scenarios | `pnpm test --include <terms>` from the root |

Each workspace package has its own `vitest.config.ts` (re-exporting `config/vitest.config.ts`) and runs `vitest run` independently via `pnpm test`; `pnpm test:unit` runs `pnpm -r test` across `config`, `packages/*`, `gallery` and `test`. A workflow folder is `test/src/integration/<workflow>`. Each `--include` term matches part of a legacy scenario case ID. A source-path scenario reads its source path through `__dirname` or a computed `require`.

Record the selected cases, the behavior they exercise and the results.

## CI

| Workflow | Checks |
| --- | --- |
| `build.yml` | Builds, type-checks and lints the packages |
| `test-build.yml` | Type-checks and lints the test program from package source |
| `test-run.yml` | Runs unit suites with Vitest without rechecking types |
| `e2e.yml` | Installs and builds a scaffolded production |
| `website.yml` | Type-checks, bakes, smoke-tests and scene-checks `website` and `gallery` |

Set `AUTOMOVIE_TEST_PROFILE=1` to profile CPU time, garbage collection and hot functions in scenario runs.
