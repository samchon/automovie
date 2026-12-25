# src/models/props/household/AutoMovieArchetypePetBowl.ts#AutoMovieArchetypePetBowl.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

In `src/internal/pet-bowl/createFoodBagArchetype.ts:24, 35, 49-72`, the food bag's film is four stiff boxes and takes no measured sheet. Repair: accept the film's measured sheet and declare the walls as yielding sheets.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

No expression in the 22 source files it reaches was found to compute mass, support, clearance, fit or placement. Their arithmetic composes authored sizes. The 8 hand-written constraint rows in those files bound the order and containment of those sizes for the compiler to check.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#feature-promise-test

Called by `src/executable/cases/fillingProps.test.ts` and `src/executable/cases/petBowlCases.ts` and `src/executable/cases/accessoryColors.test.ts`. No test, case, input table or band names `repose` and `squeeze`, so what they change is unproven. Repair: add a case for each.

- satisfied: false
