# src/executable/capture/listHumanCaptureShots.ts#listHumanCaptureShots

## @evidence .agents/skills/contracts/clauses.md#one-parametric-law-for-every-person

Holds. I read the 4 files of its import closure (`listHumanCaptureShots.ts`, `HUMAN_CAPTURE_AROUND.ts`, `HUMAN_CAPTURE_REGIONS.ts`, `readHumanCaptureView.ts`). No branch, offset or constant is kept for one person, pose or garment, and no body's coordinates or posed values are stored. What it states or draws comes from its request and by the same code for every person.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

Holds. It composes pictures from the caller's actions, parts and views and has no coefficient; it scales no length.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#deterministic-stateless-and-honest

Broken. `src/executable/capture/listHumanCaptureShots.ts:18` discards a different action that has the same name, without saying so. The code it imports calls host math that is not exactly rounded at `src/executable/capture/readHumanCaptureView.ts:25` (`Math.hypot`). Repair: report or refuse the second action; take these from `AutoMovieGeometryMath`.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-people

Unproven. Test code that calls it: `packages/human/src/executable/capture/buildHumanCaptureSurvey.test.ts`, `packages/human/src/executable/capture/underwear/buildHumanDressedMatrix.test.ts`, `packages/human/src/executable/capture/underwear/buildHumanUnderwearMatrix.test.ts`. I found none that states unrelated builds, sexes, ages and proportions (or unrelated shapes and sizes) as what it varies for this promise. Repair: add such a test through the export and name what it varies.

- satisfied: false
