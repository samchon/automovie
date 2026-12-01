# Engine

`@automovie/engine` owns universal motion primitives and the deterministic admission, staging, geometry, kinematics, simulation and playback machinery. Action laws and their vocabulary belong to `motions`, and contracts to `interface`. [Package boundaries](../../.agents/skills/project/SKILL.md#packages)

## Code

Parameterize a motion kernel by entity links, effectors and other typed data, never by an action. Check [the motion exports](src/motion/index.ts) before porting or adding a kernel, and extend the existing algorithm owner. Put a public operation in `src/<topic>/AutoMovieEngine<Name>.ts`, its private code under that topic's `internal/`, and its export in the topic barrel. [Algorithms](../../.agents/skills/development/convention.md#algorithms) · [Evidence](../../.agents/skills/contracts/SKILL.md)

## Determinism

Depend at runtime only on `@automovie/interface`, and keep `three`, React and `node:` imports out of `src/`. Draw randomness through `AutoMovieEngineRandom`. Read the wall clock only in opt-in diagnostics that cannot affect the result.

## Verify

Put cases in `test/src/features/engine/<topic>/test_engine_<topic>_<case>.ts` with closed-form expectations, and select the affected topic, as in `pnpm test:esbuild --include test_engine_kinematics`. [Testing](../../.agents/skills/development/testing.md) · [Validation](../../.agents/skills/development/validation.md)
