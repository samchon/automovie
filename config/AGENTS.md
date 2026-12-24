# Config

`@automovie/config` is the private workspace package that owns this repository's shared configuration, pure test helpers and repository checks. It holds functions and configuration, never a program. Production-shipped configs belong to `packages/cli/scaffold`.

| Task | Skill |
| --- | --- |
| Change the test runner, shared helpers, SDK boundary check, predicate check or unused-file sweep, or write predicate statements | [Shared tooling](.agents/skills/tooling/SKILL.md) |

## Names and entries

This package publishes no SDK, so its public names carry no prefix and stay plain functions. Node and Vite load its sources directly: write a relative value import with its `.ts` extension, and declare no `enum` or `namespace`.

## Shared configs

Keep `format.severity` set to `"off"` so `pnpm format` rewrites files without failing lint checks.

Pass `{ documented: true }` to `createLintConfig` only in the test program's `lint.config.ts`. Pass `{ deterministicPow: true }` in the lint config of `compiler` and of each implementation layer except `interface`, so their powers go through `AutoMovieGeometryMath.pow`, or `powBinary64` inside `geometry`.
