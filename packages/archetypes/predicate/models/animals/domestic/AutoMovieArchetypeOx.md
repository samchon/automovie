# src/models/animals/domestic/AutoMovieArchetypeOx.ts#AutoMovieArchetypeOx.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The family declares its model and variants through the SDK from `rig`, `mass`, `equipment`, `horns`, `ears` and `colors`. A review of the springs, cords, cloth, bends and formings in the source it reaches found no computed or stiff stand-in that breaks this clause.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

In `src/internal/quadruped-anatomy/declareOxHead.ts:95-104, 155-163`, a horn's seating depth is computed from its radial distance with an overflow-safe hypotenuse. Repair: anchor the horn on the head's surface and let the compiler seat it.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#feature-promise-test

Called by `src/executable/cases/cartAnimal.test.ts` and `src/executable/cases/domesticAnimalCases.ts` and `src/executable/cases/oxEquipment.test.ts`. No test, case, input table or band names `rig`, so what it changes is unproven. Repair: add a case for each.

- satisfied: false
