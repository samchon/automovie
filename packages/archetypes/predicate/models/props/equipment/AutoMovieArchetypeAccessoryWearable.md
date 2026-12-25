# src/models/props/equipment/AutoMovieArchetypeAccessoryWearable.ts#AutoMovieArchetypeAccessoryWearable.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The family declares its model and variants through the SDK from `length`, `waist`, `lap`, `sheet`, `colors`, `buckle`, `loop` and `tongue`. A review of the springs, cords, cloth, bends and formings in the source it reaches found no computed or stiff stand-in that breaks this clause.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

In `src/internal/accessory-wearable/goRoundWaist.ts:15-72`, it computes an oval polygon's arc lengths, the strap's rounds and its bend rows, a solved placement. Repair: declare the waist as a surface or path and let the compiler lay the strap round it.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#feature-promise-test

Called by `src/executable/cases/accessoryWearableCases.ts` and `src/executable/cases/limpProps.test.ts`. No test, case, input table or band names `loop`, so what it changes is unproven. Repair: add a case for each.

- satisfied: false
