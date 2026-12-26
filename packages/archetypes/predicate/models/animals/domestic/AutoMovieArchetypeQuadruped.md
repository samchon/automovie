# src/models/animals/domestic/AutoMovieArchetypeQuadruped.ts#AutoMovieArchetypeQuadruped.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Omitting `detail` keeps the original surfaces. `detail: "high"` selects rigid lofts. The selector forwards the mode to each species. The chosen head profile uses that animal's poll, nose and muzzle radius.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Only rigid drawings change. The compiler retains the original coat chains and calculates the mass and contact frames from the same body.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#feature-promise-test

`src/models/animals/domestic/AutoMovieArchetypeQuadruped.test.ts` compares joint travel and the physical model in both modes. The shared checks cover poses, sites, mass properties, solids, closed outward meshes and deterministic compilation. See also `src/executable/cases/quadrupedKinds.test.ts`.

- satisfied: true
