# src/models/props/equipment/AutoMovieArchetypeAccessoryWearable.ts#AutoMovieArchetypeAccessoryWearable.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The family declares its model and variants through the SDK from `length`, `waist`, `lap`, `sheet`, `colors`, `buckle`, `loop` and `tongue`. A review of the springs, cords, cloth, bends and formings in the source it reaches found no computed or stiff stand-in that breaks this clause.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

No expression in the source files it reaches computes mass, support, clearance, fit or placement. `createBelt.ts` declares the oval waist bend via `IAutoMovieModelBend.wrap` (`{ along: breadth, across: depth, thickness }`), the fitted belt length via a declarative `draw.laws.length` expression, and the 3 hand-written constraint rows bound the order and containment of authored sizes for the compiler to check; `goRoundWaist.ts` and `IWaistRound.ts` were removed and all 15 `accessoryWearable-` cases passed locally in `listArchetypeCases.test.ts` with `--maxWorkers=1`.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#feature-promise-test

`src/executable/cases/accessoryWearableCases.ts` (including `accessoryWearable-belt-own-loop` and `accessoryWearable-belt-loop-past-tongue`, passed locally in `listArchetypeCases.test.ts` with `--maxWorkers=1`) and `src/executable/cases/limpProps.test.ts` call it. Faulty cases expect findings for invalid inputs, and every parameter including `loop` is named by a case or test.

- satisfied: true
