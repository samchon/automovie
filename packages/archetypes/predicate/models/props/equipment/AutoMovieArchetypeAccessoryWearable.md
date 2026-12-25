# src/models/props/equipment/AutoMovieArchetypeAccessoryWearable.ts#AutoMovieArchetypeAccessoryWearable.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The family declares its model and variants through the SDK from `length`, `waist`, `lap`, `sheet`, `colors`, `buckle`, `loop` and `tongue`. A review of the springs, cords, cloth, bends and formings in the source it reaches found no computed or stiff stand-in that breaks this clause.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

In `src/internal/accessory-wearable/goRoundWaist.ts:15-72`, it computes an oval polygon's arc lengths, the strap's rounds and its bend rows, a solved placement. `IAutoMovieModelBend` currently accepts only explicit bend rows (`form`), not a waist surface for an articulated `closed` channel to wrap, so replacing `goRoundWaist.ts` requires extending the model bend contract first. Repair: extend `IAutoMovieModelBend` to wrap a declared waist surface or path and let the compiler lay the strap round it.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#feature-promise-test

`src/executable/cases/accessoryWearableCases.ts` (including `accessoryWearable-belt-own-loop` and `accessoryWearable-belt-loop-past-tongue`, passed locally in `listArchetypeCases.test.ts` with `--maxWorkers=1`) and `src/executable/cases/limpProps.test.ts` call it. Faulty cases expect findings for invalid inputs, and every parameter including `loop` is named by a case or test.

- satisfied: true
