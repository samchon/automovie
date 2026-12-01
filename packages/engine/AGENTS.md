# Engine

`@automovie/engine` owns universal motion primitives and the deterministic admission, staging, geometry, kinematics, simulation and playback machinery. Action laws and their vocabulary belong to `motions`, and contracts to `interface`. [Package boundaries](../../.agents/skills/project/SKILL.md#packages)

## Code

Parameterize a motion kernel by entity links, effectors and other typed data, never by an action. Divide every function that computes motion into stages, with only live inputs in the last. Check [the motion exports](src/motion/index.ts) before porting a kernel, and extend the existing algorithm owner. Port each kernel from a paper or open source, and invent none. [Pose by time](../../.agents/skills/motion/laws/law-design.md#pose-by-time) · [Time](../../.agents/skills/motion/laws/time.md) · [Algorithms](../../.agents/skills/development/convention.md#algorithms)

Put a public operation in `src/<topic>/AutoMovieEngine<Name>.ts`, its private code under that topic's `internal/`, and its export in the topic barrel. [Public SDK](../../.agents/skills/development/convention.md#public-sdk) · [Evidence](../../.agents/skills/contracts/SKILL.md)

## Determinism

Depend at runtime only on `@automovie/interface`, and keep `three`, React and `node:` imports out of `src/`. Draw randomness through `AutoMovieEngineRandom`. Read the wall clock only in opt-in diagnostics that cannot affect the result.

## Verify

Put cases in `test/src/features/engine/<topic>/test_engine_<topic>_<case>.ts` with closed-form expectations, and select the affected topic, as in `pnpm test:esbuild --include test_engine_kinematics`. [Primitive testing](../../.agents/skills/motion/primitives/testing.md) · [Testing](../../.agents/skills/development/testing.md)
