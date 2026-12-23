# Config

`@automovie/config` is the private workspace package that owns shared TypeScript, lint, Vitest and ESM build configuration, shared pure test helpers, the SDK boundary check (`src/sdk/check-sdk.ts`), the predicate check (`check-predicate.ts` for the repository, `check-evidence.ts` for one package) and the unused-file sweep (`src/unused/find-unused-files.ts`) for this repository. Production-shipped configs belong to `packages/cli/scaffold`.

| Task | Skill |
| --- | --- |
| Change the test runner, shared helpers, SDK boundary check, predicate check or unused-file sweep, or write predicate statements | [Shared tooling](.agents/skills/tooling/SKILL.md) |

## Shared configs

`createLintConfig` supplies the workspace correctness, formatting and boundary rules. Keep `format.severity` set to `"off"` so `pnpm format` rewrites files without failing lint checks.

Pass `{ documented: true }` only in the test program's `lint.config.ts`. Pass `{ deterministicPow: true }` in the lint config of `compiler` and of each implementation layer except `interface`, so their powers go through `AutoMovieGeometryMath.pow`, or `powBinary64` inside `geometry`.

## Verify

After changing the test runner, run the [runner checks](.agents/skills/tooling/SKILL.md#runner-checks).
