# src/executable/capture/hair/buildHumanCaptureHairMatrix.ts#buildHumanCaptureHairMatrix

## @evidence .agents/skills/contracts/clauses.md#one-parametric-law-for-every-person

Unproven. I read the public source, but not all of its import closure: 104 of 148 files (13290 lines in the closure) are unread, such as `prepareHumanBrowAppearance.ts`, `settleHumanScalpHair.ts`, `deriveHumanSeed.ts`, 101 more. A branch or stored table for one person cannot be ruled out. Repair: read those files and judge them.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

Broken. `src/executable/capture/hair/buildHumanCaptureHairMatrix.ts:68` fixes a 0.1 m sphere for every head. `src/executable/capture/hair/listHumanHairFrames.ts:19` and `:63` fix camera distances of 0.55 m and 1.1 m for every head. `src/internal/scalp-hair/shadeHumanScalp.ts:189` (-0.5), `:203` (0.88) and `:206` (0.72) state no origin. 2 further places of this kind are in the closure. Repair: size the sphere from the head; scale the distances by the head; state where the threshold and both blends come from.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#deterministic-stateless-and-honest

Broken. `src/executable/capture/prepareHumanDrawSource.ts:18` keeps a `WeakMap`. The code it imports calls host math that is not exactly rounded at `src/executable/capture/prepareHumanCaptureCamera.ts:40` (`Math.tan`), `src/executable/capture/prepareHumanCaptureCamera.ts:41` (`Math.atan`), `src/executable/capture/readHumanCaptureView.ts:25` (`Math.hypot`) and 139 further places. Repair: replace it with a plain map owned by the call; take these from `AutoMovieGeometryMath`.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-people

Broken. No tracked test under `packages/` or `test/` calls it by name. Repair: test it through its export on unrelated people, or on unrelated shapes and sizes if it reads no person.

- satisfied: false
