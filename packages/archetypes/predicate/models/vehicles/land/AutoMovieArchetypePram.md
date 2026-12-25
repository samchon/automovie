# src/models/vehicles/land/AutoMovieArchetypePram.ts#AutoMovieArchetypePram.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The family declares its model and variants through the SDK from `clearance`, `depth`, `floor`, `reach`, `grip`, `wheelWidth`, `wall`, `tyreDepth`, `wheelRim`, `spokeDiameter`, `spokes`, `castorTrail`, `frontWheels`, `hood` and 4 more. A review of the springs, cords, cloth, bends and formings in the source it reaches found no computed or stiff stand-in that breaks this clause.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

No expression in the 35 source files it reaches was found to compute mass, support, clearance, fit or placement. Their arithmetic composes authored sizes. The 6 hand-written constraint rows in those files bound the order and containment of those sizes for the compiler to check.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#feature-promise-test

Called by `src/executable/cases/pramCases.ts` and `src/executable/cases/structureModels.test.ts` and `src/models/vehicles/land/AutoMovieArchetypePram.test.ts`. No test, case, input table or band names `tyreDepth`, `wheelRim`, `castorTrail` and `build`, so what they change is unproven. Repair: add a case for each.

- satisfied: false
