# src/executable/buildExplicitModelScene.ts#buildExplicitModelScene

## @evidence .agents/skills/contracts/clauses.md#one-parametric-law-for-every-person

Holds. I read the 4 files of its import closure (`buildExplicitModelScene.ts`, `HUMAN_CAPTURE_RASTER.ts`, `humanCaptureSphereDistance.ts`, `createHumanMatrixStage.ts`). No branch, offset or constant is kept for one person, pose or garment, and no body's coordinates or posed values are stored. What it states or draws comes from its request and by the same code for every person.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

Broken. `src/executable/capture/HUMAN_CAPTURE_RASTER.ts:2` sets 960 px and states no origin. `src/executable/createHumanMatrixStage.ts:64` sets the near plane at 0.05 m and `:90` the widest hollow at 0.04 m (ESTIMATE); neither scales with the figure. Repair: state why this resolution; state both as shares of the figure's size.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#deterministic-stateless-and-honest

Broken. The code it imports calls host math that is not exactly rounded at `src/executable/createHumanMatrixStage.ts:77` (`Math.log2`). Repair: take these from `AutoMovieGeometryMath`.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-people

Broken. No tracked test under `packages/` or `test/` calls it by name. Repair: test it through its export on unrelated people, or on unrelated shapes and sizes if it reads no person.

- satisfied: false
