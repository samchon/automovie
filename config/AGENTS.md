# Config

`@automovie/config` is the private workspace package that owns shared TypeScript, lint, Vitest and ESM build configuration and shared pure test helpers (`nclose`, `vclose`, `qclose`, `throwsError`) for this repository. Production-shipped configs belong to `packages/cli/scaffold`.

## Shared configs

Follow [tooling](.agents/skills/tooling/SKILL.md) when changing the test runner, a shared helper or the SDK boundary check, or when deleting files a package no longer reaches with `pnpm unused`.

`createLintConfig` supplies the workspace correctness, formatting and boundary rules. Keep `format.severity` set to `"off"` so `pnpm format` rewrites files without failing lint checks, and pass `{ documented: true }` only for packages that lint JSDoc on their own `src/`.

`rolldown.config.ts` runs from a calling package's directory to emit ESM `.mjs` files beside `ttsc`'s CommonJS output while excluding `src/**/*.test.{ts,tsx}` and `src/internal/test/**`. `vitest.config.ts` configures unit test runs (`src/**/*.test.{ts,tsx}`) for the package in the current directory, and `src/vitest/` bundles their sources. Each unit-tested workspace package re-exports or extends it in its own `vitest.config.ts` and runs `vitest run` via `pnpm test`. `tsconfig.json` excludes package test files and `src/internal/test/` from production builds; `test/tsconfig.json` includes unit test files and `src/internal/test/` for type-checking.

## Verify

Run `pnpm test` (`pnpm test <path>` or `pnpm test -t <name>`) from this folder or `pnpm --filter @automovie/config test <path>` from the root. [Testing](../.agents/skills/development/testing/SKILL.md)
