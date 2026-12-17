# Core

`@automovie/core` owns universal motion primitives and the deterministic admission, staging, geometry, kinematics, simulation and playback machinery. Action laws and their vocabulary belong to `motions`, and contracts to `interface`. [Package boundaries](../../.agents/skills/project/SKILL.md#packages)

Read each applicable skill before starting.

| Task | Skill |
| --- | --- |
| Decide a sign, bound an error, isolate roots or keep results reproducible | [Numerics](.agents/skills/numerics/SKILL.md) |
| Construct, publish or query curves, surfaces, solids and meshes | [Geometry](.agents/skills/geometry/SKILL.md) |
| Solve chains, apply joint ranges, minimize under constraints or integrate physical responses | [Dynamics](.agents/skills/dynamics/SKILL.md) |
| Order calculations that other packages declare | [Dependency planning](.agents/skills/planning/SKILL.md) |

## Kernels

Parameterize every motion kernel by entity links, effectors and typed data, never by an action. Stage kernels so only live inputs remain at sample time. Before porting a kernel, check [the motion exports](src/motion/index.ts) for an existing one and replace it instead of adding a second. [Pose by time](../motions/.agents/skills/optimization/SKILL.md#prepare-by-input) · [Algorithms](../../.agents/skills/development/convention.md#algorithms) · [Public SDK](../../.agents/skills/development/convention.md#public-sdk)

## Determinism

Depend at runtime only on `@automovie/interface`, with no `three` or React imports in `src/`. Draw randomness only through `AutoMovieCoreRandom`. Read the wall clock only in opt-in diagnostics that cannot affect outputs.

## Verify

Run affected unit suites with `pnpm test <path>` from this package or `pnpm --filter @automovie/core test <path>` from the root. [Motion verification](../motions/.agents/skills/verification/SKILL.md) · [Testing](../../.agents/skills/development/testing/SKILL.md)
