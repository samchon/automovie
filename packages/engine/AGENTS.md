# Engine

`@automovie/engine` owns universal motion primitives and the deterministic admission, staging, geometry, kinematics, simulation and playback machinery. [Package boundaries](../../.agents/skills/project/SKILL.md#packages).

## Own reusable operations

Parameterize motion kernels by entity links, effectors and other typed data. Give action laws and their vocabulary to `motions`. Check [the motion exports](src/motion/index.ts) before porting or adding a kernel.

Extend the existing algorithm owner. Put contracts in `interface`, public operations in `src/<topic>/AutoMovieEngine<Name>.ts` and private code under its `internal/`. Route public exports through topic barrels. Follow the rules for [algorithm sources](../../.agents/skills/development/convention.md#algorithms) and [Evidence](../../.agents/skills/contracts/SKILL.md).

## Keep results deterministic

Depend at runtime only on `@automovie/interface`. Keep `three`, React and `node:` imports out of `src/`. Draw randomness through `AutoMovieEngineRandom`. Read the wall clock only in opt-in diagnostics that cannot affect the result.

## Verify

Use closed-form expectations in `test/src/features/engine/<topic>/test_engine_<topic>_<case>.ts`. Select the affected topic, for example `pnpm test:esbuild --include test_engine_kinematics`. [Testing](../../.agents/skills/development/testing.md) · [Validation](../../.agents/skills/development/validation.md).
