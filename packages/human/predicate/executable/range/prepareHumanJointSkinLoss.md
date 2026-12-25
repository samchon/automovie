# src/executable/range/prepareHumanJointSkinLoss.ts#prepareHumanJointSkinLoss

## @evidence .agents/skills/contracts/clauses.md#one-parametric-law-for-every-person

Holds. I read the 2 files of its import closure (`prepareHumanJointSkinLoss.ts`, `listLinkParents.ts`). No branch, offset or constant is kept for one person, pose or garment, and no body's coordinates or posed values are stored. What it states or draws comes from its request and by the same code for every person.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

Broken. `src/executable/range/prepareHumanJointSkinLoss.ts:141-150` gives 0.1, 0.2, 60 degrees and 150 degrees with their meanings but no origin. Repair: state where each limit comes from.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#deterministic-stateless-and-honest

Broken. The code it imports calls host math that is not exactly rounded at `src/executable/range/prepareHumanJointSkinLoss.ts:55` (`Math.hypot`), `src/executable/range/prepareHumanJointSkinLoss.ts:84` (`Math.hypot`), `src/executable/range/prepareHumanJointSkinLoss.ts:90` (`Math.cbrt`). Repair: take these from `AutoMovieGeometryMath`.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-people

Unproven. Test code that calls it: `packages/human/src/executable/range/prepareHumanJointSkinLoss.test.ts`. I found none that states unrelated builds, sexes, ages and proportions (or unrelated shapes and sizes) as what it varies for this promise. Repair: add such a test through the export and name what it varies.

- satisfied: false
