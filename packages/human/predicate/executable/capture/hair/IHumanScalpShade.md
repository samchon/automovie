# src/executable/capture/hair/IHumanScalpShade.ts#IHumanScalpShade.show

## @evidence .agents/skills/contracts/clauses.md#one-parametric-law-for-every-person

Holds. This member of `IHumanScalpShade` is a declaration without computation; it is judged by `prepareHumanScalpShade` (`src/executable/capture/hair/prepareHumanScalpShade.ts`), which implements it. I read the 6 files of its import closure (`prepareHumanScalpShade.ts`, `listHumanBodyPieces.ts`, `rideHumanBone.ts`, `shadeHumanScalp.ts`, 2 more). No branch, offset or constant is kept for one person, pose or garment, and no body's coordinates or posed values are stored. What it states or draws comes from its request and by the same code for every person.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

Broken. This member of `IHumanScalpShade` is a declaration without computation; it is judged by `prepareHumanScalpShade` (`src/executable/capture/hair/prepareHumanScalpShade.ts`), which implements it. `src/internal/scalp-hair/shadeHumanScalp.ts:189` (-0.5), `:203` (0.88) and `:206` (0.72) state no origin. `src/internal/scalp-hair/fitHumanVertexField.ts:167` stops after as many passes as vertices and does not state what returns then. Repair: state where the threshold and both blends come from; state the returned field at the pass limit.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#deterministic-stateless-and-honest

Broken. This member of `IHumanScalpShade` is a declaration without computation; it is judged by `prepareHumanScalpShade` (`src/executable/capture/hair/prepareHumanScalpShade.ts`), which implements it. The code it imports calls host math that is not exactly rounded at `src/internal/scalp-hair/fitHumanVertexField.ts:50` (`Math.hypot`), `src/internal/scalp-hair/fitHumanVertexField.ts:53` (`Math.hypot`), `src/internal/scalp-hair/fitHumanVertexField.ts:54` (`Math.hypot`) and 1 further places. Repair: take these from `AutoMovieGeometryMath`.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-people

Broken. This member of `IHumanScalpShade` is a declaration without computation; it is judged by `prepareHumanScalpShade` (`src/executable/capture/hair/prepareHumanScalpShade.ts`), which implements it. No tracked test under `packages/` or `test/` calls it by name. Repair: test it through its export on unrelated people, or on unrelated shapes and sizes if it reads no person.

- satisfied: false
