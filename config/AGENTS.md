# Config

`@automovie/config` is the private workspace package that owns shared TypeScript, lint, Vitest and ESM build configuration, shared pure test helpers, the SDK boundary check, the predicate checks and the unused-file sweep for this repository. It holds functions and configuration, never a program. Production-shipped configs belong to `packages/cli/scaffold`.

| Task | Skill |
| --- | --- |
| Change the test runner, shared helpers, SDK boundary check, predicate check or unused-file sweep, or write predicate statements | [Shared tooling](.agents/skills/tooling/SKILL.md) |

## Names and entries

This package publishes no SDK, so its public names carry no prefix and stay plain functions. Node and Vite load its sources directly: write a relative value import with its `.ts` extension, declare no `enum` or `namespace`, and import by `#config/` in the sources that `src/index.ts` reaches, which other packages compile.

## Shared configs

`createLintConfig` supplies the workspace correctness, formatting and boundary rules. Keep `format.severity` set to `"off"` so `pnpm format` rewrites files without failing lint checks.

Pass `{ documented: true }` only in the test program's `lint.config.ts`. Pass `{ deterministicPow: true }` in the lint config of `compiler` and of each implementation layer except `interface`, so their powers go through `AutoMovieGeometryMath.pow`, or `powBinary64` inside `geometry`.

## Verify

After changing the test runner, run the [runner checks](.agents/skills/tooling/SKILL.md#runner-checks).
