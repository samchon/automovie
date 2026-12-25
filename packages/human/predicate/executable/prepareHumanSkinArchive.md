# src/executable/prepareHumanSkinArchive.ts#prepareArchive

## @evidence .agents/skills/contracts/clauses.md#one-parametric-law-for-every-person

Unproven. I read the public source, but not all of its import closure: 372 of 451 files (33743 lines in the closure) are unread, such as `prepareHumanSkinSurface.ts`, `HUMAN_CONTACT_WORK.ts`, `HUMAN_SKIN_ARCHIVE_LIMIT.ts`, 369 more. A branch or stored table for one person cannot be ruled out. Repair: read those files and judge them.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

Broken. `src/internal/arm/shoulder-datum/HUMAN_SHOULDER_DATUM_FORWARD.ts:3` is an estimate from two reference bodies and states no build or age that it holds for. Repair: base it on a survey or state its range.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#deterministic-stateless-and-honest

Broken. `src/internal/body-anatomy/body-anatomy/humanBodyAnatomyPrepare.ts:48` ignores a stated share of fat that implies a mass of zero or less, without a finding. `src/internal/body-anatomy/body-fat/humanBodyFatNavy.ts:52` clamps the computed body fat to 3 to 70 percent without a finding. The code it imports calls host math that is not exactly rounded at `src/executable/measureHumanWeightSteps.ts:48` (`Math.hypot`), `src/internal/head/mouth-construction/sketchHumanMouthSac.ts:180` (`Math.cos`), `src/internal/head/mouth-construction/sketchHumanMouthSac.ts:306` (`Math.hypot`) and 167 further places. Repair: report it; report the clamp; take these from `AutoMovieGeometryMath`.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-people

Unproven. Test code that calls it: `packages/host/src/internal/page/runPageArchivePreparation.test.ts`, `packages/human/src/internal/test/skin-rig/archiveHumanTube.ts`. I found none that states unrelated builds, sexes, ages and proportions (or unrelated shapes and sizes) as what it varies for this promise. Repair: add such a test through the export and name what it varies.

- satisfied: false
