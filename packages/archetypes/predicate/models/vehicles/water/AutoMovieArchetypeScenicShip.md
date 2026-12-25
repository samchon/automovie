# src/models/vehicles/water/AutoMovieArchetypeScenicShip.ts#AutoMovieArchetypeScenicShip.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The family declares its model and variants through the SDK from `kind`, `form`, `name`, `benches`, `colors`, `build`, `masts` and `sheet`. A review of the springs, cords, cloth, bends and formings in the source it reaches found no computed or stiff stand-in that breaks this clause.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

In `src/internal/watercraft-geometry/listShipConstraints.ts`, `declareShipHelm.ts`, and `declareShipOars.ts`, the hand-written steering-wheel, tiller, and oar clearance constraint rows are removed and replaced by `apart` relations (`helm-rim` from `hull-topsides`, `tiller-bar`/`tiller-grip` from the rails, and `oar-*` from the rails) checked over each joint by the compiler.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#feature-promise-test

Called by `src/executable/cases/scenicShipCases.ts` and `src/executable/cases/waterCraftModels.test.ts` and `src/executable/cases/vehicleColors.test.ts`. No test, case, input table or band names `build` and `sheet`, so what they change is unproven. Repair: add a case for each.

- satisfied: false
