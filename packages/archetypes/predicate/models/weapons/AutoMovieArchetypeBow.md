# src/models/weapons/AutoMovieArchetypeBow.ts#AutoMovieArchetypeBow.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The family declares its model and variants through the SDK from `kind`, `sizes`, `model`, `weight` and `colors`. Setting `detail` to `"high"` shapes the rigid grip of a hand bow or rounds the underside of a crossbow stock. Omit it or use `"low"` for the original surfaces.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

`createBowArchetype` declares the hand bow's palm swell from its depth. On the crossbow it draws the stock and fore-end from their individual boxes and leaves the rail flat. The string and bending limbs keep their own motion declarations.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#feature-promise-test

`src/models/weapons/AutoMovieArchetypeBow.test.ts` compares both modes at the same seed, checks the depth of the handle or stock while the string moves and verifies the closed meshes and posed solids. The family cases also cover the original declarations in `src/executable/cases/carriedCases.ts`, `src/executable/cases/modelReaders.test.ts`, `src/internal/archery-geometry/declareCrossbow.test.ts`.

- satisfied: true
