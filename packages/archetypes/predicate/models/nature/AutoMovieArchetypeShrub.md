# src/models/nature/AutoMovieArchetypeShrub.ts#AutoMovieArchetypeShrub.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Omitting `detail` keeps the original surfaces. `detail: "high"` selects rigid lofts. Every repeated stem tapers along its own hinge axis. The crown keeps the same continuous skin and weights.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The compiler reads the stem length from its declared rise and run and lofts the stem from the root to the centre of the crown.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#feature-promise-test

`src/models/nature/AutoMovieArchetypeShrub.test.ts` compares stem length, crown weights and opposing hinge poses in both modes. The shared checks cover poses, sites, mass properties, solids, closed outward meshes and deterministic compilation. See also `src/executable/cases/natureModels.test.ts`, `src/executable/cases/plantCases.ts`, `src/executable/cases/shrub.test.ts`.

- satisfied: true
