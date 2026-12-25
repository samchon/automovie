# src/executable/createHumanCommissionedSubject.ts#createHumanCommissionedSubject

## @evidence .agents/skills/contracts/clauses.md#one-parametric-law-for-every-person

Unproven. I read the public source, but not all of its import closure: 463 of 637 files (58949 lines in the closure) are unread, such as `prepareHumanTexturedSkin.ts`, `HUMAN_SKIN_ARCHIVE_LIMIT.ts`, `HUMAN_CAPTURE_CARTOON.ts`, 460 more. A branch or stored table for one person cannot be ruled out. Repair: read those files and judge them.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

Broken. `src/executable/capture/simplifyHumanCartoonSkin.ts:18` takes 0.5 for an unstated flush and caps it at 0.3 and states no origin for either. `src/executable/capture/HUMAN_CAPTURE_RASTER.ts:2` sets 960 px and states no origin. `src/executable/capture/describeHumanCartoon.ts:44` and `:47` smooth skin over 0.008 m and cloth over 0.015 m for every size of figure. 14 further places of this kind are in the closure. Repair: state where both come from; state why this resolution; scale both by a measure of the figure.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#deterministic-stateless-and-honest

Broken. `src/executable/capture/listHumanCaptureShots.ts:18` discards a different action that has the same name, without saying so. `src/executable/capture/outfit/declareHumanOutfit.ts:42-43` throws without the authored arm, hand and knee girths, and `src/executable/buildPreparedPoseMatrix.ts:117` passes only the authored anatomy, so a person who does not state them is drawn without the outfit although the resolved body could be measured. `src/executable/capture/prepareHumanDrawSource.ts:18` keeps a `WeakMap`. 8 further places of this kind are in the closure. Repair: report or refuse the second action; pass the resolved body's girths; replace it with a plain map owned by the call.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-people

Broken. No tracked test under `packages/` or `test/` calls it by name. Repair: test it through its export on unrelated people, or on unrelated shapes and sizes if it reads no person.

- satisfied: false
