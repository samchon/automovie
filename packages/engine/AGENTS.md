# Engine

`@automovie/engine` owns universal motion primitives and the deterministic admission, staging, geometry, kinematics, simulation and playback machinery. Action laws and their vocabulary belong to `motions`, and contracts to `interface`. [Package boundaries](../../.agents/skills/project/SKILL.md#packages)

## Kernels

Parameterize every motion kernel by entity links, effectors and typed data, never by an action. Stage kernels so only live inputs remain at sample time. Check [the motion exports](src/motion/index.ts) before porting a kernel, and extend the existing owner first. [Pose by time](../../.agents/skills/motion/laws/law-design.md#pose-by-time) · [Time](../../.agents/skills/motion/laws/time.md) · [Algorithms](../../.agents/skills/development/convention.md#algorithms) · [Public SDK](../../.agents/skills/development/convention.md#public-sdk)

## Determinism

Depend at runtime only on `@automovie/interface`, with no `three` or React imports in `src/`. Draw randomness only through `AutoMovieEngineRandom`. Read the wall clock only in opt-in diagnostics that cannot affect outputs.

## Verify

Run affected unit suites with `pnpm test` from this package or `pnpm test:unit packages/engine/src/internal/kinematics` (selecting the affected paths). [Primitive testing](../../.agents/skills/motion/primitives/testing.md) · [Testing](../../.agents/skills/development/testing/SKILL.md)
