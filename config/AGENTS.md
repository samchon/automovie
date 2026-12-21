# Config

`@automovie/config` is the private workspace package that owns shared TypeScript, lint, Vitest and ESM build configuration, shared pure test helpers (`nclose`, `vclose`, `qclose`, `planRingClearance`, `throwsError`), the SDK boundary check (`check-sdk.ts`), the declaration predicate check (`check-predicate.ts`) and the unused-file sweep (`find-unused-files.ts`) for this repository. Production-shipped configs belong to `packages/cli/scaffold`.

| Task | Skill |
| --- | --- |
| Change the test runner, shared helpers, SDK boundary check, predicate check or unused-file sweep | [Shared tooling](.agents/skills/tooling/SKILL.md) |

## Shared configs

`createLintConfig` supplies the workspace correctness, formatting and boundary rules. Keep `format.severity` set to `"off"` so `pnpm format` rewrites files without failing lint checks, and pass `{ documented: true }` only in the test program's `lint.config.ts`. Documentation mode lints JSDoc only in the `src/` tree beside that config. `{ deterministicPow: true }` bans `Math.pow`, `**=` and non-square floating-point `**` in favor of `AutoMovieGeometryMath.pow`.

`rolldown.config.ts` runs from a calling package's directory to emit ESM `.mjs` files beside `ttsc`'s CommonJS output while excluding `src/**/*.test.{ts,tsx}` and `src/internal/test/**`. `vitest.config.ts` configures unit test runs (`src/**/*.test.{ts,tsx}`) for the package in the current directory, and `src/vitest/` bundles their sources.

## Verify

Run affected unit suites under the [local run rules](../.agents/skills/development/testing/running.md#local-runs). [Testing](../.agents/skills/development/testing/SKILL.md)
