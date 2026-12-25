# src/executable/capture/IHumanCaptureSkinHost.ts#IHumanCaptureSkinHost.fetch

## @evidence .agents/skills/contracts/clauses.md#one-parametric-law-for-every-person

Unproven. This member is a port that the host supplies; it is judged by `loadHumanCaptureSkin` (`src/executable/capture/loadHumanCaptureSkin.ts`), its consumer. I read the public source, but not all of its import closure: 439 of 515 files (49829 lines in the closure) are unread, such as `HUMAN_SKIN_ARCHIVE_LIMIT.ts`, `dressHumanSkin.ts`, `decodeHumanSkin.ts`, 436 more. A branch or stored table for one person cannot be ruled out. Repair: read those files and judge them.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

Broken. This member is a port that the host supplies; it is judged by `loadHumanCaptureSkin` (`src/executable/capture/loadHumanCaptureSkin.ts`), its consumer. `src/internal/scalp-hair/shadeHumanScalp.ts:189` (-0.5), `:203` (0.88) and `:206` (0.72) state no origin. `src/internal/scalp-hair/fitHumanVertexField.ts:167` stops after as many passes as vertices and does not state what returns then. `src/internal/skin-marks/HUMAN_SKIN_MARK_KINDS.ts:9-11` states its numbers per area or body as estimates judged by eye on one face and body, and no build, sex or age that they hold for. Repair: state where the threshold and both blends come from; state the returned field at the pass limit; judge them on unrelated people and state the range.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#deterministic-stateless-and-honest

Broken. This member is a port that the host supplies; it is judged by `loadHumanCaptureSkin` (`src/executable/capture/loadHumanCaptureSkin.ts`), its consumer. The code it imports calls host math that is not exactly rounded at `src/internal/skin-rig/prepareHumanSkin.ts:208` (`Math.hypot`), `src/internal/eyelashes/prepareHumanLashCardMesh.ts:47` (`Math.hypot`), `src/internal/hair-surface/prepareHumanHairCranium.ts:124` (`Math.cos`) and 344 further places. Repair: take these from `AutoMovieGeometryMath`.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-people

Unproven. This member is a port that the host supplies; it is judged by `loadHumanCaptureSkin` (`src/executable/capture/loadHumanCaptureSkin.ts`), its consumer. Test code that calls it: `packages/human/src/executable/capture/loadHumanCaptureSkin.test.ts`, `packages/human/src/internal/test/skin-rig/loadHumanSkinTube.ts`. I found none that states unrelated builds, sexes, ages and proportions (or unrelated shapes and sizes) as what it varies for this promise. Repair: add such a test through the export and name what it varies.

- satisfied: false
