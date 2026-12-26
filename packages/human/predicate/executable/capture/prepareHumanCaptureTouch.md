# src/executable/capture/prepareHumanCaptureTouch.ts#prepareHumanCaptureTouch

## @evidence .agents/skills/contracts/clauses.md#one-parametric-law-for-every-person

Holds. I read the 4 files of its import closure (`prepareHumanCaptureTouch.ts`, `nameHumanRigValues.ts`, `takeHumanProduct.ts`, `AutoMovieHumanoidBoneParents.ts`). No branch, offset or constant is kept for one person, pose or garment, and no body's coordinates or posed values are stored. What it states or draws comes from its request and by the same code for every person.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

Broken. `src/executable/capture/prepareHumanCaptureTouch.ts:81` sets a 0.0005 m, 0.5 degree, 0.001 s tolerance and states no origin. Repair: state the origin and scale the length by the person.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#deterministic-stateless-and-honest

Holds. I read the 4 files of its import closure (`prepareHumanCaptureTouch.ts`, `nameHumanRigValues.ts`, `takeHumanProduct.ts`, `AutoMovieHumanoidBoneParents.ts`). It reads no clock or random source, keeps no module-level cache or `WeakMap`, calls no inexact host math, and I found no silent default, clamp or dropped part.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-people

Unproven. Test code that calls it: `packages/human/src/executable/capture/prepareHumanCaptureTouch.test.ts`, `packages/human/src/executable/capture/underwear/buildHumanDressedMatrix.test.ts`, `packages/human/src/executable/capture/underwear/prepareHumanUnderwearMount.test.ts`. I found none that states unrelated builds, sexes, ages and proportions (or unrelated shapes and sizes) as what it varies for this promise. Repair: add such a test through the export and name what it varies.

- satisfied: false
