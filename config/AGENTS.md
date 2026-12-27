# Config

`@automovie/config` is the private package of this repository's shared configuration, pure test helpers and repository checks. It holds functions and configuration, never a program. Configuration shipped to productions belongs to `packages/cli`.

| Task | Skill |
| --- | --- |
| Change the test runner, shared helpers or SDK boundary check, or write predicate statements | [Shared tooling](.agents/skills/tooling/SKILL.md) |

Never add an exception for one file or test to make a check pass. A setting may differ by package only for a reason that holds for the whole package.

- Its public names carry no prefix and stay plain functions.
- Node and Vite load its sources directly, so write a relative value import with its `.ts` extension, and declare no `enum` or value `namespace`.
- Keep `format.severity` set to `"off"`, so that `pnpm format` rewrites files without failing lint checks.
- Pass `{ deterministicPow: true }` in the lint config of `compiler` and of each compiler implementation layer (`geometry`, `physics`, `kinematics`, `film` and `human`, excluding type-only `interface`), so that their powers go through `AutoMovieGeometryMath.pow`, or `powBinary64` inside `geometry`.
