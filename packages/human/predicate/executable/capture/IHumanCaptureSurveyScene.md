# src/executable/capture/IHumanCaptureSurveyScene.ts#IHumanCaptureSurveyScene.shown

## @evidence .agents/skills/contracts/clauses.md#one-parametric-law-for-every-person

Holds. This member of `IHumanCaptureSurveyScene` is a declaration without computation; it is judged by `buildHumanCaptureSurvey` (`src/executable/capture/buildHumanCaptureSurvey.ts`), which implements it. I read the 16 files of its import closure (`buildHumanCaptureSurvey.ts`, `prepareHumanCaptureCamera.ts`, `prepareHumanCaptureFraming.ts`, `humanCaptureSphereDistance.ts`, 12 more). No branch, offset or constant is kept for one person, pose or garment, and no body's coordinates or posed values are stored. What it states or draws comes from its request and by the same code for every person.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

Broken. This member of `IHumanCaptureSurveyScene` is a declaration without computation; it is judged by `buildHumanCaptureSurvey` (`src/executable/capture/buildHumanCaptureSurvey.ts`), which implements it. `src/executable/capture/measureHumanCaptureBones.ts:74` `SHARED = 0.25` states no origin. Repair: state where the share comes from or that it is chosen.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#deterministic-stateless-and-honest

Broken. This member of `IHumanCaptureSurveyScene` is a declaration without computation; it is judged by `buildHumanCaptureSurvey` (`src/executable/capture/buildHumanCaptureSurvey.ts`), which implements it. `src/executable/capture/prepareHumanCaptureFraming.ts:40` keeps a `WeakMap` keyed by the caller's pose object, so a mutated pose reads a stale frame. The code it imports calls host math that is not exactly rounded at `src/executable/capture/prepareHumanCaptureCamera.ts:40` (`Math.tan`), `src/executable/capture/prepareHumanCaptureCamera.ts:41` (`Math.atan`), `src/executable/capture/prepareHumanCaptureFraming.ts:66` (`Math.tan`) and 5 further places. Repair: drop the `WeakMap`; take these from `AutoMovieGeometryMath`.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-people

Unproven. This member of `IHumanCaptureSurveyScene` is a declaration without computation; it is judged by `buildHumanCaptureSurvey` (`src/executable/capture/buildHumanCaptureSurvey.ts`), which implements it. Test code that calls it: `packages/human/src/executable/capture/buildHumanCaptureSurvey.test.ts`. I found none that states unrelated builds, sexes, ages and proportions (or unrelated shapes and sizes) as what it varies for this promise. Repair: add such a test through the export and name what it varies.

- satisfied: false
