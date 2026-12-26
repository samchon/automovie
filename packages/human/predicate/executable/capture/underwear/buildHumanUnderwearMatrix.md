# src/executable/capture/underwear/buildHumanUnderwearMatrix.ts#buildHumanUnderwearMatrix

## @evidence .agents/skills/contracts/clauses.md#one-parametric-law-for-every-person

Holds. I read the 18 files of its import closure (`buildHumanUnderwearMatrix.ts`, `buildHumanCaptureSurvey.ts`, `mountHumanCaptureLayer.ts`, `prepareHumanCaptureCamera.ts`, 14 more). No branch, offset or constant is kept for one person, pose or garment, and no body's coordinates or posed values are stored. What it states or draws comes from its request and by the same code for every person.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

Broken. `src/executable/capture/measureHumanCaptureBones.ts:74` `SHARED = 0.25` states no origin. Repair: state where the share comes from or that it is chosen.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#deterministic-stateless-and-honest

The required outfit stays hidden while fitting and only the latest successful seek reveals it. Each request records its selected action before awaiting placement, so a later request cannot rename an earlier failure. Disposal reports failures of the garment and the figure in release order. Inspection rechecks the mounted layers before drawing each pass. It uses the same wearer binding as the fit, preparing one for a separately supplied layer provider when needed. The diagnostic matrix reports partial fits separately. Its regional views still reach host lens calculations in `prepareHumanCaptureCamera.ts`. Use deterministic trigonometry there.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-people

Unproven. Test code that calls it: `packages/human/src/executable/capture/underwear/buildHumanUnderwearMatrix.test.ts`, `packages/human/src/executable/capture/underwear/prepareHumanUnderwearMount.test.ts`. I found none that states unrelated builds, sexes, ages and proportions (or unrelated shapes and sizes) as what it varies for this promise. Repair: add such a test through the export and name what it varies.

- satisfied: false
