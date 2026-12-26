# src/models/props/equipment/AutoMovieArchetypeAccessoryWearable.ts#AutoMovieArchetypeAccessoryWearable.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The family declares its model and variants through the SDK from `length`, `waist`, `lap`, `sheet`, `colors`, `buckle`, `loop` and `tongue`. A review of the springs, cords, cloth, bends and formings in the source it reaches found no computed or stiff stand-in that breaks this clause.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

No expression in the source files it reaches computes mass, support, clearance, fit or placement. `createBelt.ts` declares the oval waist bend via `IAutoMovieModelBend.wrap` (`{ along: breadth, across: depth, thickness }`), solves the exact inner oval perimeter `waistRound` via `IAutoMovieModelSolve` (`type: "solve"` on the ellipse outline), derives the fitted belt length via `draw.laws.length`, and checks strap span against the first-round centerline `waistRound + pi * thickness` in `draw.constraints`; `goRoundWaist.ts` and `IWaistRound.ts` were removed and all 17 `accessoryWearable-` cases (including the eccentric `0.40 x 0.10 m` oval and circular centerline `0.80 m / 0.855 m` negative cases) pass in `listArchetypeCases.test.ts` with `--maxWorkers=1`.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#feature-promise-test

`src/executable/cases/accessoryWearableCases.ts` (including `accessoryWearable-belt-own-loop` and `accessoryWearable-belt-loop-past-tongue`, passed locally in `listArchetypeCases.test.ts` with `--maxWorkers=1`) and `src/executable/cases/limpProps.test.ts` call it. Faulty cases expect findings for invalid inputs, and every parameter including `loop` is named by a case or test.

- satisfied: true
