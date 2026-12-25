# src/executable/capture/underwear/buildHumanUnderwearMatrix.ts#buildHumanUnderwearMatrix

## @evidence .agents/skills/contracts/clauses.md#one-parametric-law-for-every-person

Holds. I read the 18 files of its import closure (`buildHumanUnderwearMatrix.ts`, `buildHumanCaptureSurvey.ts`, `mountHumanCaptureLayer.ts`, `prepareHumanCaptureCamera.ts`, 14 more). No branch, offset or constant is kept for one person, pose or garment, and no body's coordinates or posed values are stored. What it states or draws comes from its request and by the same code for every person.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

Broken. `src/executable/capture/measureHumanCaptureBones.ts:74` `SHARED = 0.25` states no origin. Repair: state where the share comes from or that it is chosen.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#deterministic-stateless-and-honest

Broken. `src/executable/capture/prepareHumanCaptureFraming.ts:40` keeps a `WeakMap` keyed by the caller's pose object, so a mutated pose reads a stale frame. The code it imports calls host math that is not exactly rounded at `src/executable/capture/prepareHumanCaptureCamera.ts:40` (`Math.tan`), `src/executable/capture/prepareHumanCaptureCamera.ts:41` (`Math.atan`), `src/executable/capture/prepareHumanCaptureFraming.ts:66` (`Math.tan`) and 5 further places. Repair: drop the `WeakMap`; take these from `AutoMovieGeometryMath`.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-people

Unproven. Test code that calls it: `packages/human/src/executable/capture/underwear/buildHumanUnderwearMatrix.test.ts`, `packages/human/src/executable/capture/underwear/prepareHumanUnderwearMount.test.ts`. I found none that states unrelated builds, sexes, ages and proportions (or unrelated shapes and sizes) as what it varies for this promise. Repair: add such a test through the export and name what it varies.

- satisfied: false
