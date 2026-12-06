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

A workflow folder is `tooling/test-runner/src/integration/<workflow>`. Each `--include` term matches part of a case ID. A source-path scenario reads its source path through `__dirname` or a computed `require`.

Record the selected cases, the behavior they exercise and the results.

## CI

`build.yml` type-checks and lints the packages as it builds them. `test-build.yml` type-checks and lints the test program from package source. `test-run.yml` checks no types. Its `test` job runs the bundled scenarios, then the bundled unit suites, and fails when either fails. `website.yml` alone checks the website and the motion benchmark's runner and staged crowd, which import the site's sources.

Set `AUTOMOVIE_TEST_PROFILE=1` to profile CPU time, garbage collection and hot functions in scenario runs.
