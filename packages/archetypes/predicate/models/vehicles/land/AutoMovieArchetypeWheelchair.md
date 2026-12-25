# src/models/vehicles/land/AutoMovieArchetypeWheelchair.ts#AutoMovieArchetypeWheelchair.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The family declares its model and variants through the SDK from `kind`, `model`, `wheelSpokes`, `handrims`, `rimStays`, `colors`, `wheelLocks`, `swingAwayFootplates` and `removableArmrests`. A review of the springs, cords, cloth, bends and formings in the source it reaches found no computed or stiff stand-in that breaks this clause.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

No expression in the 46 source files it reaches was found to compute mass, support, clearance, fit or placement. Their arithmetic composes authored sizes. The 10 hand-written constraint rows in those files bound the order and containment of those sizes for the compiler to check.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#feature-promise-test

Called by `src/executable/cases/waterCraftModels.test.ts` and `src/executable/cases/wheelchairCases.ts` and `src/executable/cases/wheelchairTransferCases.ts`. No test, case, input table or band names `rimStays`, so what it changes is unproven. Repair: add a case for each.

- satisfied: false
