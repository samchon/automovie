# Running

Follow [repair](../repair.md#the-fix) for regression tests.

## Local runs

From PowerShell, run affected [unit tests](unit.md) with `pnpm test <path>` or `pnpm test -t <name>` in the package, or `pnpm --filter <pkg> test <path>` at the root. Run a separated case or E2E suite with `pnpm --filter <pkg> test:cases -t <name>` or `pnpm --filter @automovie/human test:e2e -t <name>`. Reserve full suites and E2E scenarios for CI.

Record the selected cases, the behavior they exercise and the results.

## CI

Check path filters and the candidate revision. Report skipped workflows and steps. Dispatch a missing check only with authorization and on a branch where it is safe. Verify the site through a pull request. Never dispatch `website.yml` for verification. Successful manual runs from any branch and matching pushes to `master` replace `gh-pages`.

| Workflow | Checks |
| --- | --- |
| [build.yml](../../../../.github/workflows/build.yml) | Compiles packages with their own correctness lint rules and checks published SDK declarations |
| [test-build.yml](../../../../.github/workflows/test-build.yml) | Type-checks the test program with its [lint configuration](../../../../test/lint.config.ts) and checks SDK roots and workspace source imports |
| [test-run.yml](../../../../.github/workflows/test-run.yml) | The `unit` job runs the package unit suites with `pnpm test:unit`, checks grip contact on the reference hands with `node:grip`, ranks motion test durations and uploads `motion-test-profile`. The `cases` job plays the motion feature cases and gallery full-scene simulations in 16 shards (`test:cases`). |
| [e2e.yml](../../../../.github/workflows/e2e.yml) | Check both jobs. `recipients` runs `test_e2e_export_native` with hash-verified Blender and Godot downloads. `host` runs the remaining workspace scenarios, including browser export, checks skin preparation and archives, builds packages and tests the [installed SDK](../../../../experimental/e2e-template.ts). |
| [motion-profile.yml](../../../../.github/workflows/motion-profile.yml) | The `profile` job measures trials and scene takes across 16 shards. Check the separate `report` job for coverage and slow work. On a pull request, it also compares each case with the branch's previous report when one exists. |
| [photo-fit.yml](../../../../.github/workflows/photo-fit.yml) | On a pull request, the `reproduce` job retrains the packaged face coefficients from the pinned assets and compares them. Manual runs publish body coefficients to `photo-models`. |
| [website.yml](../../../../.github/workflows/website.yml) | Type-checks and exports the site, bakes the gallery and runs browser smoke tests, scene checks and site unit tests |

For a host regression, compare the same scenario in CI before and after repair. For a new scenario, use an authorized revision containing the test before the fix. Record both runs and identify any missing evidence.
