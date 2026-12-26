# src/models/vehicles/water/AutoMovieArchetypeDoubleScull.ts#AutoMovieArchetypeDoubleScull.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The family declares its model and variants through the SDK from `build` and `colors`. A review of the springs, cords, cloth, bends and formings in the source it reaches found no computed or stiff stand-in that breaks this clause.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

In `src/internal/watercraft-geometry/drawDoubleScull.ts` and `declareSculler.ts`, the hand-written scull-gunwale and crossing-handle constraint rows are removed and replaced by `apart` relations between each shaft and `shell` over full unconstrained `Sweep`/`Dip` travel and between each station's left and right grips/shafts over rest and synchronized sculling stroke `Sweep`/`Dip` poses (level crossing near mid-sweep and full `oarRaise`/`-oarLower` once swept clear toward catch and finish).

- satisfied: true

## @evidence .agents/skills/contracts/models.md#feature-promise-test

`src/models/vehicles/water/AutoMovieArchetypeDoubleScull.test.ts` (including non-rest shaft-vs-shell and handle-crossing negative tests), `src/executable/cases/paddleCases.ts` (`double-scull-*` including `double-scull-shaft-into-gunwale-when-raised`), `src/executable/cases/waterCraftModels.test.ts`, `src/executable/cases/roadVehicleModels.test.ts` (`a double scull`), and `src/executable/cases/archetypeFamilies.test.ts` (`AutoMovieArchetypeDoubleScull`) all passed locally under `--maxWorkers=1` after the final source edits.

- satisfied: true
