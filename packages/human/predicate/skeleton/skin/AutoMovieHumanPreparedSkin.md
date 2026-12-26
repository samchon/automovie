# src/skeleton/skin/AutoMovieHumanPreparedSkin.ts#AutoMovieHumanPreparedSkin.decode

## @evidence .agents/skills/contracts/clauses.md#one-parametric-law-for-every-person

Unproven. I read the public source, but not all of its import closure: 16 of 19 files (1233 lines in the closure) are unread, such as `decodeHumanSkin.ts`, `admitHumanSkinRows.ts`, `admitStoredHumanJaw.ts`, 13 more. A branch or stored table for one person cannot be ruled out. Repair: read those files and judge them.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

Unproven. I read the public source, but not all of its import closure: 16 of 19 files (1233 lines in the closure) are unread, such as `decodeHumanSkin.ts`, `admitHumanSkinRows.ts`, `admitStoredHumanJaw.ts`, 13 more. The origin, unit and range of its constants are unchecked. Repair: read those files and state each constant's basis.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#deterministic-stateless-and-honest

Unproven. I read the public source, but not all of its import closure: 16 of 19 files (1233 lines in the closure) are unread, such as `decodeHumanSkin.ts`, `admitHumanSkinRows.ts`, `admitStoredHumanJaw.ts`, 13 more. A silent default, clamp or dropped part cannot be ruled out. Repair: read those files and judge each limit and fallback.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-people

Unproven. Test code that calls it: `packages/human/src/internal/appearance-model/prepareHumanAppearanceHead.test.ts`, `packages/human/src/internal/skin-rig/prepareHumanSkin.test.ts`, `test/src/benchmarks/skin/checkWarmArchiveWebGL2.ts`. I found none that states unrelated builds, sexes, ages and proportions (or unrelated shapes and sizes) as what it varies for this promise. Repair: add such a test through the export and name what it varies.

- satisfied: false

# src/skeleton/skin/AutoMovieHumanPreparedSkin.ts#AutoMovieHumanPreparedSkin.dress

## @evidence .agents/skills/contracts/clauses.md#one-parametric-law-for-every-person

Unproven. `dressHumanSkin.ts` passes skin finish to `prepareHumanTexturedSkin.ts`. `prepareHumanSkinPattern.ts` projects from an authored rest address and permits only named owners. `prepareHumanSkinPaint.ts` uses one linear composition rule across owners, with independent normal and colour layers. The review of the full dressing path, including hair construction, remains incomplete. Repair: inspect the remaining imports for branches or stored tables specific to a person.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

Broken. `src/internal/scalp-hair/shadeHumanScalp.ts:189` (-0.5), `:203` (0.88) and `:206` (0.72) state no origin. `src/internal/scalp-hair/fitHumanVertexField.ts:167` stops after as many passes as vertices and does not state what returns then. `src/internal/skin-marks/HUMAN_SKIN_MARK_KINDS.ts:9-11` states its numbers per area or body as estimates judged by eye on one face and body, and no build, sex or age that they hold for. Repair: state where the threshold and both blends come from; state the returned field at the pass limit; judge them on unrelated people and state the range.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#deterministic-stateless-and-honest

Broken. The code it imports calls host math that is not exactly rounded at `src/internal/eyelashes/prepareHumanLashCardMesh.ts:47` (`Math.hypot`), `src/internal/hair-surface/prepareHumanHairCranium.ts:124` (`Math.cos`), `src/internal/scalp-hair/coverHumanScalp.ts:43` (`Math.hypot`) and 243 further places. Repair: take these from `AutoMovieGeometryMath`.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-people

Unproven. Test code that calls it: `packages/human/src/internal/appearance-model/prepareHumanAppearanceHead.test.ts`. I found none that states unrelated builds, sexes, ages and proportions (or unrelated shapes and sizes) as what it varies for this promise. Repair: add such a test through the export and name what it varies.

- satisfied: false

# src/skeleton/skin/AutoMovieHumanPreparedSkin.ts#AutoMovieHumanPreparedSkin.encode

## @evidence .agents/skills/contracts/clauses.md#one-parametric-law-for-every-person

Holds. I read the 8 files of its import closure (`AutoMovieHumanPreparedSkin.ts`, `encodeHumanSkin.ts`, `skinArchiveMetadata.ts`, `storeHumanMesh.ts`, 4 more). No branch, offset or constant is kept for one person, pose or garment, and no body's coordinates or posed values are stored. What it states or draws comes from its request and by the same code for every person.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

Holds. The quantisation steps are stated with their error in `src/internal/skin-rig/archive/skinShapeSteps.ts` (2^20 per metre, at most 0.83 um); 255 and 65535 are the ranges of the stored integers.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#deterministic-stateless-and-honest

Holds. I read the 8 files of its import closure (`AutoMovieHumanPreparedSkin.ts`, `encodeHumanSkin.ts`, `skinArchiveMetadata.ts`, `storeHumanMesh.ts`, 4 more). It reads no clock or random source, keeps no module-level cache or `WeakMap`, calls no inexact host math, and I found no silent default, clamp or dropped part.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-people

Unproven. Test code that calls it: `packages/human/src/internal/appearance-model/prepareHumanAppearanceHead.test.ts`, `packages/human/src/internal/skin-rig/prepareHumanSkin.test.ts`, `packages/human/src/internal/test/skin-rig/archiveHumanTube.ts`. I found none that states unrelated builds, sexes, ages and proportions (or unrelated shapes and sizes) as what it varies for this promise. Repair: add such a test through the export and name what it varies.

- satisfied: false

# src/skeleton/skin/AutoMovieHumanPreparedSkin.ts#AutoMovieHumanPreparedSkin.identity

## @evidence .agents/skills/contracts/clauses.md#one-parametric-law-for-every-person

Holds. I read the 2 files of its import closure (`AutoMovieHumanPreparedSkin.ts`, `digestHumanSkin.ts`). No branch, offset or constant is kept for one person, pose or garment, and no body's coordinates or posed values are stored. What it states or draws comes from its request and by the same code for every person.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

Holds. It digests the caller's data and has no constant.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#deterministic-stateless-and-honest

Holds. I read the 2 files of its import closure (`AutoMovieHumanPreparedSkin.ts`, `digestHumanSkin.ts`). It reads no clock or random source, keeps no module-level cache or `WeakMap`, calls no inexact host math, and I found no silent default, clamp or dropped part.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-people

Unproven. Test code that calls it: `packages/human/src/internal/appearance-model/prepareHumanAppearanceHead.test.ts`, `packages/human/src/internal/skin-rig/prepareHumanSkin.test.ts`. I found none that states unrelated builds, sexes, ages and proportions (or unrelated shapes and sizes) as what it varies for this promise. Repair: add such a test through the export and name what it varies.

- satisfied: false

# src/skeleton/skin/AutoMovieHumanPreparedSkin.ts#AutoMovieHumanPreparedSkin.prepare

## @evidence .agents/skills/contracts/clauses.md#one-parametric-law-for-every-person

Unproven. I read the public source, but not all of its import closure: 206 of 248 files (21917 lines in the closure) are unread, such as `bindRegisteredHumanSkin.ts`, `prepareHumanSkin.ts`, `registeredBodyMesh.ts`, 203 more. A branch or stored table for one person cannot be ruled out. Repair: read those files and judge them.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

Unproven. I read the public source, but not all of its import closure: 206 of 248 files (21917 lines in the closure) are unread, such as `bindRegisteredHumanSkin.ts`, `prepareHumanSkin.ts`, `registeredBodyMesh.ts`, 203 more. The origin, unit and range of its constants are unchecked. Repair: read those files and state each constant's basis.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#deterministic-stateless-and-honest

Broken. The code it imports calls host math that is not exactly rounded at `src/internal/skin-rig/prepareHumanSkin.ts:208` (`Math.hypot`), `src/internal/body-correctives/prepareBoneEndTargets.ts:89` (`Math.hypot`), `src/internal/body-correctives/prepareBoneEndTargets.ts:117` (`Math.hypot`) and 113 further places. Repair: take these from `AutoMovieGeometryMath`.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-people

Unproven. Test code that calls it: `packages/human/src/internal/skin-rig/prepareHumanSkin.test.ts`, `packages/human/src/internal/test/skin-rig/archiveHumanTube.ts`. I found none that states unrelated builds, sexes, ages and proportions (or unrelated shapes and sizes) as what it varies for this promise. Repair: add such a test through the export and name what it varies.

- satisfied: false

# src/skeleton/skin/AutoMovieHumanPreparedSkin.ts#AutoMovieHumanPreparedSkin.specIdentity

## @evidence .agents/skills/contracts/clauses.md#one-parametric-law-for-every-person

Holds. I read the 2 files of its import closure (`AutoMovieHumanPreparedSkin.ts`, `digestHumanSkinSpec.ts`). No branch, offset or constant is kept for one person, pose or garment, and no body's coordinates or posed values are stored. What it states or draws comes from its request and by the same code for every person.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

Holds. It digests the caller's specification and has no constant.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#deterministic-stateless-and-honest

Holds. I read the 2 files of its import closure (`AutoMovieHumanPreparedSkin.ts`, `digestHumanSkinSpec.ts`). It reads no clock or random source, keeps no module-level cache or `WeakMap`, calls no inexact host math, and I found no silent default, clamp or dropped part.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-people

Unproven. Test code that calls it: `packages/human/src/executable/subjects.test.ts`. I found none that states unrelated builds, sexes, ages and proportions (or unrelated shapes and sizes) as what it varies for this promise. Repair: add such a test through the export and name what it varies.

- satisfied: false
