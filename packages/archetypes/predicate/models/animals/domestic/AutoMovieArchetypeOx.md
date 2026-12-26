# src/models/animals/domestic/AutoMovieArchetypeOx.ts#AutoMovieArchetypeOx.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Omitting `detail` keeps the original surfaces. `detail: "high"` selects rigid lofts. The head profile uses the ox's own radius and poll-to-nose length. Horns and separate ear attachments keep their original frames.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Only rigid drawings change. The compiler retains the original coat chains and calculates the mass and contact frames from the same body.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#feature-promise-test

`src/models/animals/domestic/AutoMovieArchetypeQuadruped.test.ts` compares joint travel and the physical model in both modes. The shared checks cover poses, sites, mass properties, solids, closed outward meshes and deterministic compilation. See also `src/executable/cases/cartAnimal.test.ts`, `src/executable/cases/domesticAnimalCases.ts`, `src/executable/cases/oxEquipment.test.ts`.

- satisfied: true
