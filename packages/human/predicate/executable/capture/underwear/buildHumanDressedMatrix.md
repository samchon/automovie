# src/executable/capture/underwear/buildHumanDressedMatrix.ts#buildHumanDressedMatrix

## @evidence .agents/skills/contracts/clauses.md#one-parametric-law-for-every-person

Unproven. I read the public source, but not all of its import closure: 66 of 95 files (5429 lines in the closure) are unread, such as `prepareHumanSkinAppearance.ts`, `settleHumanSkinFinish.ts`, `HUMAN_JOINT_TABLE.ts`, 63 more. A branch or stored table for one person cannot be ruled out. Repair: read those files and judge them.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

Broken. `src/executable/capture/measureHumanCaptureBones.ts:74` `SHARED = 0.25` states no origin. Repair: state where the share comes from or that it is chosen.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#deterministic-stateless-and-honest

The instance owns its source mapping, layers and current placement. A required outfit records each new appearance mesh with its parent at mounting. A failed mount identifies the wearer and initial pose. A stale brow or lash update or a detached mesh keeps the wearer hidden. The dressed matrix releases the finish in reverse layer order before releasing the figure. If both fail, the caller receives both exceptions. The capture camera still computes the close-up field angle with host functions in `prepareHumanCaptureCamera.ts`. Replace them with the deterministic geometry operations.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-people

Unproven. Test code that calls it: `packages/human/src/executable/capture/underwear/buildHumanDressedMatrix.test.ts`, `packages/human/src/executable/capture/underwear/prepareHumanUnderwearMount.test.ts`. I found none that states unrelated builds, sexes, ages and proportions (or unrelated shapes and sizes) as what it varies for this promise. Repair: add such a test through the export and name what it varies.

- satisfied: false
