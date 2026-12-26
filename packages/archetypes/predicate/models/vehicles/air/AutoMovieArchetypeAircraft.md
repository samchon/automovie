# src/models/vehicles/air/AutoMovieArchetypeAircraft.ts#AutoMovieArchetypeAircraft.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The family declares its model and variants through the SDK from `sizes`, `build` and `colors`. Setting `detail` to `"high"` lofts the cowling and tailcone from their fuselage stations. Omit it or use `"low"` for the original surfaces.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

`createAircraft` declares the cowling between the firewall and propeller and the tailcone between the cabin and tail stations. Their heights and half widths also locate the physical seams, independent of the corner profiles.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#feature-promise-test

`src/models/vehicles/air/AutoMovieArchetypeAircraft.test.ts` compares both modes at the same seed, checks the cowling span as the propeller and yoke turn and verifies the closed meshes and posed solids. The family cases also cover the original declarations in `src/executable/cases/aircraftCases.ts`, `src/executable/cases/animalAndAircraftModels.test.ts`, `src/executable/cases/vehicleColors.test.ts`.

- satisfied: true
