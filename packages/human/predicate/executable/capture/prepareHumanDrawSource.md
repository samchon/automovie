# src/executable/capture/prepareHumanDrawSource.ts#prepareHumanDrawSource

## @evidence .agents/skills/contracts/clauses.md#one-parametric-law-for-every-person

Holds. I read its one file. No branch, offset or constant is kept for one person, pose or garment, and no body's coordinates or posed values are stored. What it states or draws comes from its request and by the same code for every person.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

Holds. It maps drawn vertices to their sources and has no constant or length.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#deterministic-stateless-and-honest

Broken. `src/executable/capture/prepareHumanDrawSource.ts:18` keeps a `WeakMap`. Repair: replace it with a plain map owned by the call.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-people

Unproven. Test code that calls it: `packages/human/src/executable/capture/prepareHumanDrawSource.test.ts`, `packages/human/src/executable/capture/mountHumanCaptureFinish.test.ts`. I found none that states unrelated builds, sexes, ages and proportions (or unrelated shapes and sizes) as what it varies for this promise. Repair: add such a test through the export and name what it varies.

- satisfied: false
