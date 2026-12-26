# src/models/vehicles/land/AutoMovieArchetypeBicycle.ts#AutoMovieArchetypeBicycle.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The family declares its model and variants through the SDK from `stem`, `gears`, `spokes`, `colors` and `build`. Setting `detail` to `"high"` rounds the saddle from the rear support to the nose. Omit it or use `"low"` for the original surfaces.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

`createBicycleArchetype.ts` declares both pedals above ground and specifies the top rim of the inclined post against the underside of the saddle. The compiler places the post and checks the pedals over the crank's full turn. The saddle sections locate the crown, flanks and nose from the physical dimensions. The loft compiler interpolates them and builds the mesh.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#feature-promise-test

`src/models/vehicles/land/AutoMovieArchetypeBicycle.test.ts` checks the rear, shoulder and nose widths, thickness and length on three saddles. It measures the seat site and the post against the saddle in both modes through steering and crank travel. It checks the closed meshes and posed solids, two additional tapers and the limits where either region has zero length. The family cases also cover the original declarations in `src/executable/cases/bicycleCases.ts`, `src/executable/cases/gymMechanisms.test.ts` and `src/executable/cases/roadVehicleModels.test.ts`.

- satisfied: true
