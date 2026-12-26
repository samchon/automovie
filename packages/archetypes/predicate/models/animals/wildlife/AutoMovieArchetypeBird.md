# src/models/animals/wildlife/AutoMovieArchetypeBird.ts#AutoMovieArchetypeBird.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Omitting `detail` keeps the original surfaces. `detail: "high"` selects rigid lofts. The bill tapers along its strut. The inner and outer wings have separate profiles in the shoulder and wrist frames.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Wing sections use the declared span, chord and bone lengths. The compiler interpolates the feathers and builds each mesh.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#feature-promise-test

`src/models/animals/wildlife/AutoMovieArchetypeBird.test.ts` compares wingtip span, shoulder and wrist travel in both modes. The shared checks cover poses, sites, mass properties, solids, closed outward meshes and deterministic compilation. See also `src/executable/cases/birdModel.test.ts`, `src/executable/cases/wildlifeCases.ts`.

- satisfied: true
