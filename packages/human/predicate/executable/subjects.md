# src/executable/subjects.ts#subjects

## @evidence .agents/skills/contracts/clauses.md#one-parametric-law-for-every-person

Unproven. I read the public source, but not all of its import closure: 469 of 715 files (63372 lines in the closure) are unread, such as `HUMAN_CAPTURE_PEOPLE.ts`, `HUMAN_CAPTURE_POSES.ts`, `F1_PARAMETERS.ts`, 466 more. A branch or stored table for one person cannot be ruled out. Repair: read those files and judge them.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

Broken. `src/executable/capture/HUMAN_CAPTURE_RASTER.ts:2` sets 960 px and states no origin. `src/executable/createHumanMatrixStage.ts:64` sets the near plane at 0.05 m and `:90` the widest hollow at 0.04 m (ESTIMATE); neither scales with the figure. `src/executable/capture/simplifyHumanCartoonSkin.ts:18` takes 0.5 for an unstated flush and caps it at 0.3 and states no origin for either. 15 further places of this kind are in the closure. Repair: state why this resolution; state both as shares of the figure's size; state where both come from.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#deterministic-stateless-and-honest

Broken. `src/internal/measure-estimate/createHumanPerson.ts:23` passes a percentile share to `normalQuantile` unchecked: its iteration gives NaN for a share outside [0, 1] and about 7.9 standard deviations for 0 or 1, with no finding. `src/internal/parameter-resolution/inferHumanBody.ts:29` and `:35` call `readHumanMeasures` without `notes`, so an across-back shoulder width that cannot be met is dropped without a finding. `src/executable/capture/listHumanCaptureShots.ts:18` discards a different action that has the same name, without saying so. 12 further places of this kind are in the closure. Repair: refuse or report a share outside (0, 1); pass the notes and return them; report or refuse the second action.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-people

Unproven. Test code that calls it: `packages/human/src/executable/subjects.test.ts`. I found none that states unrelated builds, sexes, ages and proportions (or unrelated shapes and sizes) as what it varies for this promise. Repair: add such a test through the export and name what it varies.

- satisfied: false
