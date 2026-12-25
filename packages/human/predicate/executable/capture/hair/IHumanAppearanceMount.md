# src/executable/capture/hair/IHumanAppearanceMount.ts#IHumanAppearanceMount.apply

## @evidence .agents/skills/contracts/clauses.md#one-parametric-law-for-every-person

Unproven. This member of `IHumanAppearanceMount` is a declaration without computation; it is judged by `prepareHumanAppearanceMount` (`src/executable/capture/hair/prepareHumanAppearanceMount.ts`), which implements it. I read the public source, but not all of its import closure: 104 of 142 files (12920 lines in the closure) are unread, such as `prepareHumanBrowAppearance.ts`, `settleHumanScalpHair.ts`, `deriveHumanSeed.ts`, 101 more. A branch or stored table for one person cannot be ruled out. Repair: read those files and judge them.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

Broken. This member of `IHumanAppearanceMount` is a declaration without computation; it is judged by `prepareHumanAppearanceMount` (`src/executable/capture/hair/prepareHumanAppearanceMount.ts`), which implements it. `src/internal/scalp-hair/shadeHumanScalp.ts:189` (-0.5), `:203` (0.88) and `:206` (0.72) state no origin. `src/executable/capture/hair-material/buildHumanHairTexture.ts:9` sets anisotropy 8 and states no origin. `src/internal/scalp-hair/fitHumanVertexField.ts:167` stops after as many passes as vertices and does not state what returns then. Repair: state where the threshold and both blends come from; state why 8; state the returned field at the pass limit.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#deterministic-stateless-and-honest

Broken. This member of `IHumanAppearanceMount` is a declaration without computation; it is judged by `prepareHumanAppearanceMount` (`src/executable/capture/hair/prepareHumanAppearanceMount.ts`), which implements it. `src/executable/capture/prepareHumanDrawSource.ts:18` keeps a `WeakMap`. The code it imports calls host math that is not exactly rounded at `src/internal/hair-style/prepareHumanHairBody.ts:45` (`Math.hypot`), `src/internal/hair-style/prepareHumanHairBody.ts:46` (`Math.hypot`), `src/internal/hair-style/prepareHumanHairBody.ts:47` (`Math.hypot`) and 136 further places. Repair: replace it with a plain map owned by the call; take these from `AutoMovieGeometryMath`.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-people

Unproven. This member of `IHumanAppearanceMount` is a declaration without computation; it is judged by `prepareHumanAppearanceMount` (`src/executable/capture/hair/prepareHumanAppearanceMount.ts`), which implements it. Test code that calls it: `packages/human/src/executable/capture/hair/prepareHumanAppearanceMount.test.ts`. I found none that states unrelated builds, sexes, ages and proportions (or unrelated shapes and sizes) as what it varies for this promise. Repair: add such a test through the export and name what it varies.

- satisfied: false

# src/executable/capture/hair/IHumanAppearanceMount.ts#IHumanAppearanceMount.dispose

## @evidence .agents/skills/contracts/clauses.md#one-parametric-law-for-every-person

Unproven. This member of `IHumanAppearanceMount` is a declaration without computation; it is judged by `prepareHumanAppearanceMount` (`src/executable/capture/hair/prepareHumanAppearanceMount.ts`), which implements it. I read the public source, but not all of its import closure: 104 of 142 files (12920 lines in the closure) are unread, such as `prepareHumanBrowAppearance.ts`, `settleHumanScalpHair.ts`, `deriveHumanSeed.ts`, 101 more. A branch or stored table for one person cannot be ruled out. Repair: read those files and judge them.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

Broken. This member of `IHumanAppearanceMount` is a declaration without computation; it is judged by `prepareHumanAppearanceMount` (`src/executable/capture/hair/prepareHumanAppearanceMount.ts`), which implements it. `src/internal/scalp-hair/shadeHumanScalp.ts:189` (-0.5), `:203` (0.88) and `:206` (0.72) state no origin. `src/executable/capture/hair-material/buildHumanHairTexture.ts:9` sets anisotropy 8 and states no origin. `src/internal/scalp-hair/fitHumanVertexField.ts:167` stops after as many passes as vertices and does not state what returns then. Repair: state where the threshold and both blends come from; state why 8; state the returned field at the pass limit.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#deterministic-stateless-and-honest

Broken. This member of `IHumanAppearanceMount` is a declaration without computation; it is judged by `prepareHumanAppearanceMount` (`src/executable/capture/hair/prepareHumanAppearanceMount.ts`), which implements it. `src/executable/capture/prepareHumanDrawSource.ts:18` keeps a `WeakMap`. The code it imports calls host math that is not exactly rounded at `src/internal/hair-style/prepareHumanHairBody.ts:45` (`Math.hypot`), `src/internal/hair-style/prepareHumanHairBody.ts:46` (`Math.hypot`), `src/internal/hair-style/prepareHumanHairBody.ts:47` (`Math.hypot`) and 136 further places. Repair: replace it with a plain map owned by the call; take these from `AutoMovieGeometryMath`.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-people

Unproven. This member of `IHumanAppearanceMount` is a declaration without computation; it is judged by `prepareHumanAppearanceMount` (`src/executable/capture/hair/prepareHumanAppearanceMount.ts`), which implements it. Test code that calls it: `packages/human/src/executable/capture/hair/prepareHumanAppearanceMount.test.ts`. I found none that states unrelated builds, sexes, ages and proportions (or unrelated shapes and sizes) as what it varies for this promise. Repair: add such a test through the export and name what it varies.

- satisfied: false

# src/executable/capture/hair/IHumanAppearanceMount.ts#IHumanAppearanceMount.update

## @evidence .agents/skills/contracts/clauses.md#one-parametric-law-for-every-person

Unproven. This member of `IHumanAppearanceMount` is a declaration without computation; it is judged by `prepareHumanAppearanceMount` (`src/executable/capture/hair/prepareHumanAppearanceMount.ts`), which implements it. I read the public source, but not all of its import closure: 104 of 142 files (12920 lines in the closure) are unread, such as `prepareHumanBrowAppearance.ts`, `settleHumanScalpHair.ts`, `deriveHumanSeed.ts`, 101 more. A branch or stored table for one person cannot be ruled out. Repair: read those files and judge them.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

Broken. This member of `IHumanAppearanceMount` is a declaration without computation; it is judged by `prepareHumanAppearanceMount` (`src/executable/capture/hair/prepareHumanAppearanceMount.ts`), which implements it. `src/internal/scalp-hair/shadeHumanScalp.ts:189` (-0.5), `:203` (0.88) and `:206` (0.72) state no origin. `src/executable/capture/hair-material/buildHumanHairTexture.ts:9` sets anisotropy 8 and states no origin. `src/internal/scalp-hair/fitHumanVertexField.ts:167` stops after as many passes as vertices and does not state what returns then. Repair: state where the threshold and both blends come from; state why 8; state the returned field at the pass limit.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#deterministic-stateless-and-honest

Broken. This member of `IHumanAppearanceMount` is a declaration without computation; it is judged by `prepareHumanAppearanceMount` (`src/executable/capture/hair/prepareHumanAppearanceMount.ts`), which implements it. `src/executable/capture/prepareHumanDrawSource.ts:18` keeps a `WeakMap`. The code it imports calls host math that is not exactly rounded at `src/internal/hair-style/prepareHumanHairBody.ts:45` (`Math.hypot`), `src/internal/hair-style/prepareHumanHairBody.ts:46` (`Math.hypot`), `src/internal/hair-style/prepareHumanHairBody.ts:47` (`Math.hypot`) and 136 further places. Repair: replace it with a plain map owned by the call; take these from `AutoMovieGeometryMath`.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-people

Unproven. This member of `IHumanAppearanceMount` is a declaration without computation; it is judged by `prepareHumanAppearanceMount` (`src/executable/capture/hair/prepareHumanAppearanceMount.ts`), which implements it. Test code that calls it: `packages/human/src/executable/capture/hair/prepareHumanAppearanceMount.test.ts`. I found none that states unrelated builds, sexes, ages and proportions (or unrelated shapes and sizes) as what it varies for this promise. Repair: add such a test through the export and name what it varies.

- satisfied: false
