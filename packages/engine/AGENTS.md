# Engine

`@automovie/engine` owns universal motion primitives and the deterministic admission, staging, geometry, kinematics, simulation and playback machinery. Action laws and their vocabulary belong to `motions`, and contracts to `interface`. [Package boundaries](../../.agents/skills/project/SKILL.md#packages)

## Kernels

Parameterize every motion kernel by entity links, effectors and typed data, never by an action. Stage kernels so only live inputs remain at sample time. Check [the motion exports](src/motion/index.ts) before porting a kernel, and extend the existing owner first. [Pose by time](../../.agents/skills/motion/laws/law-design.md#pose-by-time) · [Time](../../.agents/skills/motion/laws/time.md) · [Algorithms](../../.agents/skills/development/convention.md#algorithms) · [Public SDK](../../.agents/skills/development/convention.md#public-sdk)

Pre-pack immutable hull coordinates, bounds, precomputed matrices and extreme-vertex tables into typed arrays at construction or preparation rather than rebuilding or rotating vertices per query. Define any internal symbol attached to a public geometric object as non-enumerable (`Object.defineProperty` with `enumerable: false`) so structural equality checks and object inspections ignore it.

Screen shape pairs with bounding-sphere or AABB broadphase checks before running certified exact GJK or EPA, and use exact single-pass error-bounded screening before invoking higher-cost fallbacks. Factor symmetric positive-definite normal systems with Cholesky decomposition gated on a scaled Schur pivot before falling back to general elimination, and stop iterative descents once the caller's admission predicate or `AutoMovieEngineFilmTolerance` holds.

## Determinism

Depend at runtime only on `@automovie/interface`, with no `three` or React imports in `src/`. Draw randomness only through `AutoMovieEngineRandom`. Read the wall clock only in opt-in diagnostics that cannot affect outputs.

## Verify

Run affected unit suites with `pnpm test <path>` from this package or `pnpm --filter @automovie/engine test <path>` from the root. [Primitive testing](../../.agents/skills/motion/primitives/testing.md) · [Testing](../../.agents/skills/development/testing/SKILL.md)
