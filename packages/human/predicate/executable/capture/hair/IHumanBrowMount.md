# src/executable/capture/hair/IHumanBrowMount.ts#IHumanBrowMount.apply

## @evidence .agents/skills/contracts/clauses.md#one-parametric-law-for-every-person

Holds. This member of `IHumanBrowMount` is a declaration without computation; it is judged by `prepareHumanBrowMount` (`src/executable/capture/hair/prepareHumanBrowMount.ts`), which implements it. I read the 16 files of its import closure (`prepareHumanBrowMount.ts`, `buildHumanHairPictureMaterial.ts`, `shadeHumanBrowHairs.ts`, `humanBrowMaterial.ts`, 12 more). No branch, offset or constant is kept for one person, pose or garment, and no body's coordinates or posed values are stored. What it states or draws comes from its request and by the same code for every person.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

Broken. This member of `IHumanBrowMount` is a declaration without computation; it is judged by `prepareHumanBrowMount` (`src/executable/capture/hair/prepareHumanBrowMount.ts`), which implements it. `src/executable/capture/hair-material/buildHumanHairTexture.ts:9` sets anisotropy 8 and states no origin. Repair: state why 8.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#deterministic-stateless-and-honest

Broken. This member of `IHumanBrowMount` is a declaration without computation; it is judged by `prepareHumanBrowMount` (`src/executable/capture/hair/prepareHumanBrowMount.ts`), which implements it. The code it imports calls host math that is not exactly rounded at `src/internal/hair-material/absorbHumanHair.ts:23` (`Math.exp`). Repair: take these from `AutoMovieGeometryMath`.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-people

Broken. This member of `IHumanBrowMount` is a declaration without computation; it is judged by `prepareHumanBrowMount` (`src/executable/capture/hair/prepareHumanBrowMount.ts`), which implements it. No tracked test under `packages/` or `test/` calls it by name. Repair: test it through its export on unrelated people, or on unrelated shapes and sizes if it reads no person.

- satisfied: false

# src/executable/capture/hair/IHumanBrowMount.ts#IHumanBrowMount.dispose

## @evidence .agents/skills/contracts/clauses.md#one-parametric-law-for-every-person

Holds. This member of `IHumanBrowMount` is a declaration without computation; it is judged by `prepareHumanBrowMount` (`src/executable/capture/hair/prepareHumanBrowMount.ts`), which implements it. I read the 16 files of its import closure (`prepareHumanBrowMount.ts`, `buildHumanHairPictureMaterial.ts`, `shadeHumanBrowHairs.ts`, `humanBrowMaterial.ts`, 12 more). No branch, offset or constant is kept for one person, pose or garment, and no body's coordinates or posed values are stored. What it states or draws comes from its request and by the same code for every person.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

Broken. This member of `IHumanBrowMount` is a declaration without computation; it is judged by `prepareHumanBrowMount` (`src/executable/capture/hair/prepareHumanBrowMount.ts`), which implements it. `src/executable/capture/hair-material/buildHumanHairTexture.ts:9` sets anisotropy 8 and states no origin. Repair: state why 8.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#deterministic-stateless-and-honest

Broken. This member of `IHumanBrowMount` is a declaration without computation; it is judged by `prepareHumanBrowMount` (`src/executable/capture/hair/prepareHumanBrowMount.ts`), which implements it. The code it imports calls host math that is not exactly rounded at `src/internal/hair-material/absorbHumanHair.ts:23` (`Math.exp`). Repair: take these from `AutoMovieGeometryMath`.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-people

Broken. This member of `IHumanBrowMount` is a declaration without computation; it is judged by `prepareHumanBrowMount` (`src/executable/capture/hair/prepareHumanBrowMount.ts`), which implements it. No tracked test under `packages/` or `test/` calls it by name. Repair: test it through its export on unrelated people, or on unrelated shapes and sizes if it reads no person.

- satisfied: false

# src/executable/capture/hair/IHumanBrowMount.ts#IHumanBrowMount.update

## @evidence .agents/skills/contracts/clauses.md#one-parametric-law-for-every-person

Holds. This member of `IHumanBrowMount` is a declaration without computation; it is judged by `prepareHumanBrowMount` (`src/executable/capture/hair/prepareHumanBrowMount.ts`), which implements it. I read the 16 files of its import closure (`prepareHumanBrowMount.ts`, `buildHumanHairPictureMaterial.ts`, `shadeHumanBrowHairs.ts`, `humanBrowMaterial.ts`, 12 more). No branch, offset or constant is kept for one person, pose or garment, and no body's coordinates or posed values are stored. What it states or draws comes from its request and by the same code for every person.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

Broken. This member of `IHumanBrowMount` is a declaration without computation; it is judged by `prepareHumanBrowMount` (`src/executable/capture/hair/prepareHumanBrowMount.ts`), which implements it. `src/executable/capture/hair-material/buildHumanHairTexture.ts:9` sets anisotropy 8 and states no origin. Repair: state why 8.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#deterministic-stateless-and-honest

Broken. This member of `IHumanBrowMount` is a declaration without computation; it is judged by `prepareHumanBrowMount` (`src/executable/capture/hair/prepareHumanBrowMount.ts`), which implements it. The code it imports calls host math that is not exactly rounded at `src/internal/hair-material/absorbHumanHair.ts:23` (`Math.exp`). Repair: take these from `AutoMovieGeometryMath`.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-people

Broken. This member of `IHumanBrowMount` is a declaration without computation; it is judged by `prepareHumanBrowMount` (`src/executable/capture/hair/prepareHumanBrowMount.ts`), which implements it. No tracked test under `packages/` or `test/` calls it by name. Repair: test it through its export on unrelated people, or on unrelated shapes and sizes if it reads no person.

- satisfied: false
