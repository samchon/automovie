# src/models/vehicles/land/AutoMovieArchetypeBicycle.ts#AutoMovieArchetypeBicycle.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The family declares its model and variants through the SDK from `stem`, `gears`, `spokes`, `colors` and `build`. Setting `detail` to `"high"` rounds the saddle from the rear support to the nose. Omit it or use `"low"` for the original surfaces.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

In `src/internal/vehicle-structures/drawBicycle.ts` and `createBicycleArchetype.ts`, the hand-written pedal ground-clearance constraint row is removed and replaced by `{ type: "above", things: ["pedal-left", "pedal-right"] }` checked by the compiler over the crank's full turn.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#feature-promise-test

`src/models/vehicles/land/AutoMovieArchetypeBicycle.test.ts` compares both modes at the same seed, checks saddle length through steering and crank travel and verifies the closed meshes and posed solids. The family cases also cover the original declarations in `src/executable/cases/bicycleCases.ts`, `src/executable/cases/gymMechanisms.test.ts`, `src/executable/cases/roadVehicleModels.test.ts`.

- satisfied: true
