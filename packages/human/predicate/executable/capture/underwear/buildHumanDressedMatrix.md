# src/executable/capture/underwear/buildHumanDressedMatrix.ts#buildHumanDressedMatrix

## @evidence .agents/skills/contracts/clauses.md#one-parametric-law-for-every-person

Unproven. I read the public source, but not all of its import closure: 66 of 95 files (5429 lines in the closure) are unread, such as `prepareHumanSkinAppearance.ts`, `settleHumanSkinFinish.ts`, `HUMAN_JOINT_TABLE.ts`, 63 more. A branch or stored table for one person cannot be ruled out. Repair: read those files and judge them.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

Broken. `src/executable/capture/measureHumanCaptureBones.ts:74` `SHARED = 0.25` states no origin. Repair: state where the share comes from or that it is chosen.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#deterministic-stateless-and-honest

Broken. `src/executable/capture/prepareHumanDrawSource.ts:18` keeps a `WeakMap`. `src/executable/capture/prepareHumanCaptureFraming.ts:40` keeps a `WeakMap` keyed by the caller's pose object, so a mutated pose reads a stale frame. The code it imports calls host math that is not exactly rounded at `src/executable/capture/prepareHumanCaptureCamera.ts:40` (`Math.tan`), `src/executable/capture/prepareHumanCaptureCamera.ts:41` (`Math.atan`), `src/executable/capture/prepareHumanCaptureFraming.ts:66` (`Math.tan`) and 24 further places. Repair: replace it with a plain map owned by the call; drop the `WeakMap`; take these from `AutoMovieGeometryMath`.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-people

Unproven. Test code that calls it: `packages/human/src/executable/capture/underwear/buildHumanDressedMatrix.test.ts`, `packages/human/src/executable/capture/underwear/prepareHumanUnderwearMount.test.ts`. I found none that states unrelated builds, sexes, ages and proportions (or unrelated shapes and sizes) as what it varies for this promise. Repair: add such a test through the export and name what it varies.

- satisfied: false
