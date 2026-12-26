# src/executable/capture/hair-material/IHumanHairMaterials.ts#IHumanHairMaterials.cards

## @evidence .agents/skills/contracts/clauses.md#one-parametric-law-for-every-person

Holds. This member of `IHumanHairMaterials` is a declaration without computation; it is judged by `prepareHumanHairMaterials` (`src/executable/capture/hair-material/prepareHumanHairMaterials.ts`), which implements it. I read the 12 files of its import closure (`prepareHumanHairMaterials.ts`, `buildHumanHairTexture.ts`, `humanHairCardMaterial.ts`, `humanHairMaterial.ts`, 8 more). No branch, offset or constant is kept for one person, pose or garment, and no body's coordinates or posed values are stored. What it states or draws comes from its request and by the same code for every person.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

Broken. This member of `IHumanHairMaterials` is a declaration without computation; it is judged by `prepareHumanHairMaterials` (`src/executable/capture/hair-material/prepareHumanHairMaterials.ts`), which implements it. `src/executable/capture/hair-material/buildHumanHairTexture.ts:9` sets anisotropy 8 and states no origin. Repair: state why 8.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#deterministic-stateless-and-honest

Broken. This member of `IHumanHairMaterials` is a declaration without computation; it is judged by `prepareHumanHairMaterials` (`src/executable/capture/hair-material/prepareHumanHairMaterials.ts`), which implements it. The code it imports calls host math that is not exactly rounded at `src/internal/hair-material/absorbHumanHair.ts:23` (`Math.exp`). Repair: take these from `AutoMovieGeometryMath`.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-people

Unproven. This member of `IHumanHairMaterials` is a declaration without computation; it is judged by `prepareHumanHairMaterials` (`src/executable/capture/hair-material/prepareHumanHairMaterials.ts`), which implements it. Test code that calls it: `packages/human/src/executable/capture/hair-material/prepareHumanHairMaterials.test.ts`. I found none that states unrelated builds, sexes, ages and proportions (or unrelated shapes and sizes) as what it varies for this promise. Repair: add such a test through the export and name what it varies.

- satisfied: false

# src/executable/capture/hair-material/IHumanHairMaterials.ts#IHumanHairMaterials.dispose

## @evidence .agents/skills/contracts/clauses.md#one-parametric-law-for-every-person

Holds. This member of `IHumanHairMaterials` is a declaration without computation; it is judged by `prepareHumanHairMaterials` (`src/executable/capture/hair-material/prepareHumanHairMaterials.ts`), which implements it. I read the 12 files of its import closure (`prepareHumanHairMaterials.ts`, `buildHumanHairTexture.ts`, `humanHairCardMaterial.ts`, `humanHairMaterial.ts`, 8 more). No branch, offset or constant is kept for one person, pose or garment, and no body's coordinates or posed values are stored. What it states or draws comes from its request and by the same code for every person.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

Broken. This member of `IHumanHairMaterials` is a declaration without computation; it is judged by `prepareHumanHairMaterials` (`src/executable/capture/hair-material/prepareHumanHairMaterials.ts`), which implements it. `src/executable/capture/hair-material/buildHumanHairTexture.ts:9` sets anisotropy 8 and states no origin. Repair: state why 8.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#deterministic-stateless-and-honest

Broken. This member of `IHumanHairMaterials` is a declaration without computation; it is judged by `prepareHumanHairMaterials` (`src/executable/capture/hair-material/prepareHumanHairMaterials.ts`), which implements it. The code it imports calls host math that is not exactly rounded at `src/internal/hair-material/absorbHumanHair.ts:23` (`Math.exp`). Repair: take these from `AutoMovieGeometryMath`.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-people

Unproven. This member of `IHumanHairMaterials` is a declaration without computation; it is judged by `prepareHumanHairMaterials` (`src/executable/capture/hair-material/prepareHumanHairMaterials.ts`), which implements it. Test code that calls it: `packages/human/src/executable/capture/hair-material/prepareHumanHairMaterials.test.ts`. I found none that states unrelated builds, sexes, ages and proportions (or unrelated shapes and sizes) as what it varies for this promise. Repair: add such a test through the export and name what it varies.

- satisfied: false

# src/executable/capture/hair-material/IHumanHairMaterials.ts#IHumanHairMaterials.shaft

## @evidence .agents/skills/contracts/clauses.md#one-parametric-law-for-every-person

Holds. This member of `IHumanHairMaterials` is a declaration without computation; it is judged by `prepareHumanHairMaterials` (`src/executable/capture/hair-material/prepareHumanHairMaterials.ts`), which implements it. I read the 12 files of its import closure (`prepareHumanHairMaterials.ts`, `buildHumanHairTexture.ts`, `humanHairCardMaterial.ts`, `humanHairMaterial.ts`, 8 more). No branch, offset or constant is kept for one person, pose or garment, and no body's coordinates or posed values are stored. What it states or draws comes from its request and by the same code for every person.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

Broken. This member of `IHumanHairMaterials` is a declaration without computation; it is judged by `prepareHumanHairMaterials` (`src/executable/capture/hair-material/prepareHumanHairMaterials.ts`), which implements it. `src/executable/capture/hair-material/buildHumanHairTexture.ts:9` sets anisotropy 8 and states no origin. Repair: state why 8.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#deterministic-stateless-and-honest

Broken. This member of `IHumanHairMaterials` is a declaration without computation; it is judged by `prepareHumanHairMaterials` (`src/executable/capture/hair-material/prepareHumanHairMaterials.ts`), which implements it. The code it imports calls host math that is not exactly rounded at `src/internal/hair-material/absorbHumanHair.ts:23` (`Math.exp`). Repair: take these from `AutoMovieGeometryMath`.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-people

Unproven. This member of `IHumanHairMaterials` is a declaration without computation; it is judged by `prepareHumanHairMaterials` (`src/executable/capture/hair-material/prepareHumanHairMaterials.ts`), which implements it. Test code that calls it: `packages/human/src/executable/capture/hair-material/prepareHumanHairMaterials.test.ts`. I found none that states unrelated builds, sexes, ages and proportions (or unrelated shapes and sizes) as what it varies for this promise. Repair: add such a test through the export and name what it varies.

- satisfied: false

# src/executable/capture/hair-material/IHumanHairMaterials.ts#IHumanHairMaterials.strands

## @evidence .agents/skills/contracts/clauses.md#one-parametric-law-for-every-person

Holds. This member of `IHumanHairMaterials` is a declaration without computation; it is judged by `prepareHumanHairMaterials` (`src/executable/capture/hair-material/prepareHumanHairMaterials.ts`), which implements it. I read the 12 files of its import closure (`prepareHumanHairMaterials.ts`, `buildHumanHairTexture.ts`, `humanHairCardMaterial.ts`, `humanHairMaterial.ts`, 8 more). No branch, offset or constant is kept for one person, pose or garment, and no body's coordinates or posed values are stored. What it states or draws comes from its request and by the same code for every person.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

Broken. This member of `IHumanHairMaterials` is a declaration without computation; it is judged by `prepareHumanHairMaterials` (`src/executable/capture/hair-material/prepareHumanHairMaterials.ts`), which implements it. `src/executable/capture/hair-material/buildHumanHairTexture.ts:9` sets anisotropy 8 and states no origin. Repair: state why 8.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#deterministic-stateless-and-honest

Broken. This member of `IHumanHairMaterials` is a declaration without computation; it is judged by `prepareHumanHairMaterials` (`src/executable/capture/hair-material/prepareHumanHairMaterials.ts`), which implements it. The code it imports calls host math that is not exactly rounded at `src/internal/hair-material/absorbHumanHair.ts:23` (`Math.exp`). Repair: take these from `AutoMovieGeometryMath`.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-people

Unproven. This member of `IHumanHairMaterials` is a declaration without computation; it is judged by `prepareHumanHairMaterials` (`src/executable/capture/hair-material/prepareHumanHairMaterials.ts`), which implements it. Test code that calls it: `packages/human/src/executable/capture/hair-material/prepareHumanHairMaterials.test.ts`. I found none that states unrelated builds, sexes, ages and proportions (or unrelated shapes and sizes) as what it varies for this promise. Repair: add such a test through the export and name what it varies.

- satisfied: false
