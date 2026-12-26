# src/executable/capture/skin-appearance/IHumanSkinPainter.ts#IHumanSkinPainter.apply

## @evidence .agents/skills/contracts/clauses.md#one-parametric-law-for-every-person

Holds. This member of `IHumanSkinPainter` is a declaration without computation; it is judged by `prepareHumanSkinPaint` (`src/executable/capture/skin-appearance/prepareHumanSkinPaint.ts`), which implements it. I read the 2 files of its import closure (`prepareHumanSkinPaint.ts`, `listHumanBodyPieces.ts`). No branch, offset or constant is kept for one person, pose or garment, and no body's coordinates or posed values are stored. What it states or draws comes from its request and by the same code for every person.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

Holds. This member of `IHumanSkinPainter` is a declaration without computation; it is judged by `prepareHumanSkinPaint` (`src/executable/capture/skin-appearance/prepareHumanSkinPaint.ts`), which implements it. It paints the caller's prepared skin and has no constant or length.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#deterministic-stateless-and-honest

Holds. This member of `IHumanSkinPainter` is a declaration without computation; it is judged by `prepareHumanSkinPaint` (`src/executable/capture/skin-appearance/prepareHumanSkinPaint.ts`), which implements it. I read the 2 files of its import closure (`prepareHumanSkinPaint.ts`, `listHumanBodyPieces.ts`). It reads no clock or random source, keeps no module-level cache or `WeakMap`, calls no inexact host math, and I found no silent default, clamp or dropped part.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-people

Unproven. This member of `IHumanSkinPainter` is a declaration without computation; it is judged by `prepareHumanSkinPaint` (`src/executable/capture/skin-appearance/prepareHumanSkinPaint.ts`), which implements it. Test code that calls it: `packages/human/src/executable/capture/skin-appearance/prepareHumanSkinPaint.test.ts`, `packages/human/src/executable/capture/underwear/buildHumanDressedMatrix.test.ts`, `packages/human/src/executable/capture/underwear/prepareHumanUnderwearMount.test.ts`. I found none that states unrelated builds, sexes, ages and proportions (or unrelated shapes and sizes) as what it varies for this promise. Repair: add such a test through the export and name what it varies.

- satisfied: false

# src/executable/capture/skin-appearance/IHumanSkinPainter.ts#IHumanSkinPainter.dispose

## @evidence .agents/skills/contracts/clauses.md#one-parametric-law-for-every-person

Holds. This member of `IHumanSkinPainter` is a declaration without computation; it is judged by `prepareHumanSkinPaint` (`src/executable/capture/skin-appearance/prepareHumanSkinPaint.ts`), which implements it. I read the 2 files of its import closure (`prepareHumanSkinPaint.ts`, `listHumanBodyPieces.ts`). No branch, offset or constant is kept for one person, pose or garment, and no body's coordinates or posed values are stored. What it states or draws comes from its request and by the same code for every person.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

Holds. This member of `IHumanSkinPainter` is a declaration without computation; it is judged by `prepareHumanSkinPaint` (`src/executable/capture/skin-appearance/prepareHumanSkinPaint.ts`), which implements it. It paints the caller's prepared skin and has no constant or length.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#deterministic-stateless-and-honest

Holds. This member of `IHumanSkinPainter` is a declaration without computation; it is judged by `prepareHumanSkinPaint` (`src/executable/capture/skin-appearance/prepareHumanSkinPaint.ts`), which implements it. I read the 2 files of its import closure (`prepareHumanSkinPaint.ts`, `listHumanBodyPieces.ts`). It reads no clock or random source, keeps no module-level cache or `WeakMap`, calls no inexact host math, and I found no silent default, clamp or dropped part.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-people

Unproven. This member of `IHumanSkinPainter` is a declaration without computation; it is judged by `prepareHumanSkinPaint` (`src/executable/capture/skin-appearance/prepareHumanSkinPaint.ts`), which implements it. Test code that calls it: `packages/human/src/executable/capture/skin-appearance/prepareHumanSkinPaint.test.ts`, `packages/human/src/executable/capture/underwear/buildHumanDressedMatrix.test.ts`, `packages/human/src/executable/capture/underwear/prepareHumanUnderwearMount.test.ts`. I found none that states unrelated builds, sexes, ages and proportions (or unrelated shapes and sizes) as what it varies for this promise. Repair: add such a test through the export and name what it varies.

- satisfied: false
