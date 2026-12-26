# src/models/animals/domestic/AutoMovieArchetypeCat.ts#AutoMovieArchetypeCat.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Omitting `detail` keeps the original surfaces. `detail: "high"` selects rigid lofts. The head profile uses the selected head girth and snout length. Each ear tapers from its existing hinge.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Only rigid drawings change. The compiler retains the original coat chains and calculates the mass and contact frames from the same body.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#feature-promise-test

`src/models/animals/domestic/AutoMovieArchetypeQuadruped.test.ts` compares joint travel and the physical model in both modes. The shared checks cover poses, sites, mass properties, solids, closed outward meshes and deterministic compilation. See also `src/executable/cases/domesticAnimalCases.ts`, `src/executable/cases/quadrupedModels.test.ts`.

- satisfied: true
