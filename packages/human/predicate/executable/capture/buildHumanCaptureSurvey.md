# src/executable/capture/buildHumanCaptureSurvey.ts#buildHumanCaptureSurvey

## @evidence .agents/skills/contracts/clauses.md#one-parametric-law-for-every-person

Holds. I read the 16 files of its import closure (`buildHumanCaptureSurvey.ts`, `prepareHumanCaptureCamera.ts`, `prepareHumanCaptureFraming.ts`, `humanCaptureSphereDistance.ts`, 12 more). No branch, offset or constant is kept for one person, pose or garment, and no body's coordinates or posed values are stored. What it states or draws comes from its request and by the same code for every person.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

Broken. `src/executable/capture/measureHumanCaptureBones.ts:74` `SHARED = 0.25` states no origin. Repair: state where the share comes from or that it is chosen.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#deterministic-stateless-and-honest

The survey passes placement faults to the receiving inspection before marking an action as placed. It shares one placement across views. The regional lens still uses host tangent and arctangent in `prepareHumanCaptureCamera.ts`. Move this projection to the deterministic geometry functions.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-people

Unproven. Test code that calls it: `packages/human/src/executable/capture/buildHumanCaptureSurvey.test.ts`. I found none that states unrelated builds, sexes, ages and proportions (or unrelated shapes and sizes) as what it varies for this promise. Repair: add such a test through the export and name what it varies.

- satisfied: false
