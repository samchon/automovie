# Core

`@automovie/core` contains only the remaining implementations awaiting replacement at their callers. Add new computations to the owning compiler family. Follow [compiler ownership](../../.agents/skills/project/SKILL.md#compiler-ownership) when assigning a calculation to a service. Keep authored vocabulary and composition in the declaration packages and shared types in `interface`.

Read each applicable skill before starting.

| Task | Skill |
| --- | --- |
| Transfer a calculation and retire the old path | [Calculation ownership](.agents/skills/transfer/SKILL.md) |
| Decide a sign, bound an error, isolate roots or keep results reproducible | [Numerics](../geometry/.agents/skills/numerics/SKILL.md) |
| Construct, publish or query curves, surfaces, solids and meshes | [Geometry](../geometry/.agents/skills/geometry/SKILL.md) |
| Solve chains, apply joint ranges, minimize under constraints or integrate physical responses | [Dynamics](../physics/.agents/skills/dynamics/SKILL.md) |
| Order calculations that other packages declare | [Dependency planning](../geometry/.agents/skills/planning/SKILL.md) |

## Kernels

Trace the requested result to a real reader. Check the governing law, evidence, units and failure conditions before keeping a calculation. Remove superseded paths when their last callers use the compiler. A wrapper around an obsolete calculation preserves its assumptions.

Parameterize shared kernels by typed values such as links and effectors. Keep them independent of action names, declarations, execution history and caller caches. The compiler selects and prepares the work, records dependencies and owns reuse. Return enough information for it to decide feasibility and report failures. Leave only evaluation of live inputs at sample time. [Work](../../.agents/skills/optimization/work.md) · [Algorithms](../../.agents/skills/development/convention.md#algorithms) · [Public SDK](../../.agents/skills/development/convention.md#public-sdk)

## Determinism

Depend at runtime only on `@automovie/interface`, `@automovie/geometry` and `@automovie/physics`, with no `three` or React imports in `src/`. Use `AutoMovieGeometryRandom` as the sole source of [reproducible draws](../geometry/.agents/skills/numerics/determinism.md) in this package. Read the wall clock only in opt-in diagnostics that cannot affect outputs.

## Verify

Run affected unit suites with `pnpm test <path>` from this package or `pnpm --filter @automovie/core test <path>` from the root. [Motion verification](../motions/.agents/skills/verification/SKILL.md) · [Testing](../../.agents/skills/development/testing/SKILL.md)
