# src/models/vehicles/land/AutoMovieArchetypeCar.ts#AutoMovieArchetypeCar.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The family declares its model and variants through the SDK from `kind`, `model`, `tyre`, `body`, `name`, `measurements`, `drive`, `cockpit`, `engine`, `build` and `colors`. Setting `detail` to `"high"` wraps the bumper around the front corners. Omit it or use `"low"` for the original surfaces.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

`declareCarShell` binds three bumper sections to the floor, bumper top, half width and sheet depth. The rear edge stays against the shell. The compiler places the bonnet from its own hinge and release.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#feature-promise-test

`src/models/vehicles/land/AutoMovieArchetypeCar.test.ts` compares both modes at the same seed, checks the bumper width as the bonnet opens and verifies the closed meshes and posed solids. The family cases also cover the original declarations in `src/executable/cases/carCases.ts`, `src/executable/cases/carCockpitCases.ts`, `src/executable/cases/carWheelCases.ts`.

- satisfied: true
