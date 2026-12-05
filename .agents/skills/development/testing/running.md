# Running

Reproduce a defect at its owning entry point. For an added or changed regression test, record its failure on the unrepaired code as [repair](../repair.md#the-fix) describes.

## Local runs

Run only the affected cases, from PowerShell. Run the full suite only in CI.

| Cases | Command |
| --- | --- |
| Unit suites | `pnpm test:unit <paths>` or `--test-name-pattern <name>` |
| One package's unit suites | `pnpm test` from the package |
| Integration checks | `pnpm test:unit test/src/integration/<workflow>` |
| Scenarios | `pnpm test:esbuild --include <terms>` |
| Scenarios reading their source path | `pnpm test --include <terms>` from the root |

Each `--include` term matches part of a case ID. A scenario reads its source path through `__dirname` or a computed `require`.

Record the selected cases, the behavior they exercise and the results.

## CI

CI runs unit suites and scenarios across four shards. When type checking fails, CI still runs the scenarios from the esbuild bundle and keeps the check failed. Set `AUTOMOVIE_TEST_PROFILE=1` to profile CPU time, garbage collection and hot functions in scenario runs.
