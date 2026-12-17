# E2E tests

Use one scenario per distinct host or installation contract. Cover the underlying logic in the owning package's [unit suite](unit.md).

## Workspace hosts

Exercise a real browser, GPU, encoder, CLI process, server or other external process in `test/src/e2e/<workflow>/test_e2e_<behavior>.ts`. Export a function matching the file stem for `@nestia/e2e` (`DynamicExecutor`). Assert with `node:assert/strict`. Keep host fixtures beside the scenario or under `test/src/internal/`.

## Installed SDK

Put cases that require installation or verification of published exports in `test/src/fixtures/e2e-template-sdk/test_sdk_<behavior>.ts`. The [template runner](../../../../experimental/e2e-template.ts) copies them into a scaffolded production and runs them against the installed packages. Keep workspace-only helpers out of that production.
