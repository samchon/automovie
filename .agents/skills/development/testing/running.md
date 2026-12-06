# Running

Reproduce a defect at its owning entry point. For an added or changed regression test, record its failure on the unrepaired code as [repair](../repair.md#the-fix) describes.

## Local runs

Run only the affected cases, from PowerShell. Run the full suite only in CI.

| Cases | Command |
| --- | --- |
| Unit suites | `pnpm test:unit <paths>` or `--test-name-pattern <name>` |
| One package's unit suites | `pnpm test` from the package |
| Integration checks | `pnpm test:unit <workflow folder>` |
| Scenarios | `pnpm test:esbuild --include <terms>` |
| Source-path scenarios | `pnpm test --include <terms>` from the root |

A workflow folder is `test/src/integration/<workflow>`. Each `--include` term matches part of a case ID. A source-path scenario reads its source path through `__dirname` or a computed `require`.

Record the selected cases, the behavior they exercise and the results.

## CI

| Workflow | Checks |
| --- | --- |
| `build.yml` | Builds, type-checks and lints the packages |
| `test-build.yml` | Type-checks and lints the test program from package source |
| `test-run.yml` | Runs bundled scenarios and unit suites without rechecking types |
| `test-benchmark.yml` | Compares motion benchmarks and CPU profiles |
| `e2e.yml` | Installs and builds a scaffolded production |
| `website.yml` | Type-checks, bakes, smoke-tests and scene-checks `website` and `gallery` |

Set `AUTOMOVIE_TEST_PROFILE=1` to profile CPU time, garbage collection and hot functions in scenario runs.
