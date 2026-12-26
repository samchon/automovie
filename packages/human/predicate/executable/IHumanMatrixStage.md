# src/executable/IHumanMatrixStage.ts#IHumanMatrixStage.light

## @evidence .agents/skills/contracts/clauses.md#one-parametric-law-for-every-person

Holds. This member of `IHumanMatrixStage` is a declaration without computation; it is judged by `createHumanMatrixStage` (`src/executable/createHumanMatrixStage.ts`), which implements it. I read its one file. No branch, offset or constant is kept for one person, pose or garment, and no body's coordinates or posed values are stored. What it states or draws comes from its request and by the same code for every person.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

Broken. This member of `IHumanMatrixStage` is a declaration without computation; it is judged by `createHumanMatrixStage` (`src/executable/createHumanMatrixStage.ts`), which implements it. `src/executable/createHumanMatrixStage.ts:64` sets the near plane at 0.05 m and `:90` the widest hollow at 0.04 m (ESTIMATE); neither scales with the figure. Repair: state both as shares of the figure's size.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#deterministic-stateless-and-honest

Broken. This member of `IHumanMatrixStage` is a declaration without computation; it is judged by `createHumanMatrixStage` (`src/executable/createHumanMatrixStage.ts`), which implements it. The code it imports calls host math that is not exactly rounded at `src/executable/createHumanMatrixStage.ts:77` (`Math.log2`). Repair: take these from `AutoMovieGeometryMath`.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-people

Unproven. This member of `IHumanMatrixStage` is a declaration without computation; it is judged by `createHumanMatrixStage` (`src/executable/createHumanMatrixStage.ts`), which implements it. Test code that calls it: `packages/human/src/internal/test/skin-rig/createHumanCaptureTubeFigure.ts`. I found none that states unrelated builds, sexes, ages and proportions (or unrelated shapes and sizes) as what it varies for this promise. Repair: add such a test through the export and name what it varies.

- satisfied: false
