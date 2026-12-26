# src/models/vehicles/water/AutoMovieArchetypeBoat.ts#AutoMovieArchetypeBoat.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The family declares its model and variants through the SDK from `kind`, `form`, `name`, `measurements`, `model`, `layup`, `thwarts`, `oars` and `colors`. Setting `detail` to `"high"` rounds the outside of each plank between the keel and the gunwale. Omit it or use `"low"` for the original surfaces.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

`declareBoat` pairs each side plank with its two adjacent transverse sections by feature index. Both sides share the keel and gunwale stations. The hull form, thwarts and oar locks are declared independently of that surface choice.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#feature-promise-test

`src/models/vehicles/water/AutoMovieArchetypeBoat.test.ts` compares both modes at the same seed, checks the hull length on a canoe, a rowboat and a pulling boat and verifies the closed meshes and posed solids. The family cases also cover the original declarations in `src/executable/cases/boatModel.test.ts`, `src/executable/cases/boatSeatCases.ts`, `src/executable/cases/oarPlacement.test.ts`, `src/executable/cases/archetypeFamilies.test.ts`.

- satisfied: true
