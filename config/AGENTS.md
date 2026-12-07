# Config

`@automovie/config` is the private workspace package that owns shared TypeScript, lint, Evidence and ESM build configuration for this repository. Production-shipped configs belong to `packages/template/scaffold`, and production Evidence assembly belongs to `packages/evidence`.

## Shared configs

`createLintConfig` supplies the workspace correctness, formatting and boundary rules. Keep `format.severity` set to `"off"` so `pnpm format` rewrites files without failing lint checks, and pass `{ documented: true }` only for packages that lint JSDoc on their own `src/`.

`createEvidenceConfig` selects `src/*.ts` and `src/*/*.ts` (excluding `*.test.ts`) against `../../.agents/skills/contracts/development/`. Keep callers two levels below the repository root with public declarations at those depths and private code deeper under `src/internal/`.

`rolldown.config.ts` runs from a calling package's directory to emit ESM `.mjs` files beside `ttsc`'s CommonJS output while excluding `src/**/*.test.{ts,tsx}`. `tsconfig.json` excludes package test files from production builds; `test/tsconfig.json` includes them for type-checking.

## Verify

Run `pnpm test` from this folder or `pnpm test:unit config/src`. [Testing](../.agents/skills/development/testing/SKILL.md)
