# src/models/vehicles/water/AutoMovieArchetypeBoat.ts#AutoMovieArchetypeBoat.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The family declares its model and variants through the SDK from `kind`, `form`, `name`, `measurements`, `model`, `layup`, `thwarts`, `oars` and `colors`. A review of the springs, cords, cloth, bends and formings in the source it reaches found no computed or stiff stand-in that breaks this clause.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

No expression in the 38 source files it reaches was found to compute mass, support, clearance, fit or placement. Their arithmetic composes authored sizes. The 17 hand-written constraint rows in those files bound the order and containment of those sizes for the compiler to check.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#feature-promise-test

Called by `src/executable/cases/boatModel.test.ts` and `src/executable/cases/boatSeatCases.ts` and `src/executable/cases/oarPlacement.test.ts`. Unproven: `src/internal/watercraft-geometry/createBoatArchetype.ts` changed after that run, in which `archetypeFamilies.test.ts` failed for the boat. Repair: read these tests in the next CI run.

- satisfied: false
