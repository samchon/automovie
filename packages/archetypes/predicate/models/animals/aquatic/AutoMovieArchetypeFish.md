# src/models/animals/aquatic/AutoMovieArchetypeFish.ts#AutoMovieArchetypeFish.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Omitting `detail` keeps the original surfaces. `detail: "high"` selects rigid lofts. Each body link shares a cross section with the next at the hinge. The outline keeps the measured width and depth.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The physical links and fins retain their original shapes. The compiler draws the visible contours after assembly.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#feature-promise-test

`src/internal/fish-geometry/declareFish.test.ts` checks section dimensions and compares body and fin travel in both modes. The shared checks cover poses, sites, mass properties, solids, closed outward meshes and deterministic compilation. See also `src/executable/cases/animalAndAircraftModels.test.ts`, `src/executable/cases/wildlifeCases.ts`, `src/models/animals/aquatic/AutoMovieArchetypeFish.test.ts`.

- satisfied: true
