# src/models/animals/domestic/AutoMovieArchetypeMule.ts#AutoMovieArchetypeMule.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Omitting `detail` keeps the original surfaces. `detail: "high"` selects rigid lofts. The mule's head and plate ears follow its stated body proportions at the selected withers height.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Only rigid drawings change. The compiler retains the original coat chains and calculates the mass and contact frames from the same body.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#feature-promise-test

`src/models/animals/domestic/AutoMovieArchetypeQuadruped.test.ts` compares joint travel and the physical model in both modes. The shared checks cover poses, sites, mass properties, solids, closed outward meshes and deterministic compilation. See also `src/executable/cases/equidBones.test.ts`, `src/executable/cases/stirrup.test.ts`, `src/models/animals/domestic/AutoMovieArchetypeMule.test.ts`.

- satisfied: true
