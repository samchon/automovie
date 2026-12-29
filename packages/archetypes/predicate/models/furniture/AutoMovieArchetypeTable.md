# src/models/furniture/AutoMovieArchetypeTable.ts#AutoMovieArchetypeTable.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

High detail rounds the top corners of a table or counter, whether it stands on legs, pedestals or a base. Omit `detail` or choose `"low"` for the original surfaces.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The two section planes are the upper and lower faces of the top. The compiler resolves the supports, handholds and work surface from the same draw.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#feature-promise-test

`AutoMovieArchetypeTable.test.ts` measures the corner setback, length and stacking surface on all three supports. The existing contract cases include `packages/motions/src/executable/cases/staged/places/placedSupport.test.ts` and `packages/motions/src/executable/cases/staged/places/placedFurniture.test.ts` and `src/executable/cases/furnitureLiftCases.ts`.

- satisfied: true
