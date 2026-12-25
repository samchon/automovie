# src/models/architecture/building/AutoMovieArchetypeDoor.ts#AutoMovieArchetypeDoor.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The family declares its model and variants through the SDK from `hardware`, `grip`, `projection`, `latchTurn`, `backset`, `kind`, `deadbolt`, `build`, `colors`, `nominalWidth`, `nominalHeight`, `nominalThickness`, `latchBackset`, `lever` and 1 more. A review of the springs, cords, cloth, bends and formings in the source it reaches found no computed or stiff stand-in that breaks this clause.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

In `src/internal/building-openings/constrainDoorDeadbolt.ts:19-45`, three rows work out by hand the room that the deadbolt's thumbturn sweeps at any turn. Repair: declare that room as relations the compiler reads over the thumbturn's joint.

In `src/internal/building-openings/doorClearance.ts:16-31`, the passage's clear width is computed as `width - width cos(swing) - thickness sin(swing)`, a clearance formula. Repair: declare the passage's two ends on the leaf and the jamb and let the compiler measure the width between them.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#feature-promise-test

`src/executable/cases/breakageCases.ts` and `src/executable/cases/doorHardwareCases.ts` and `src/executable/cases/modelReaders.test.ts` call it and passed in CI run 51805852049 at `5800ea4073`; the archetypes source it reaches is unchanged since. The case harness reads the model's mass, the ends of its finite joint travels and its sites. A faulty case or test expects the finding for an input it cannot honour, and each parameter is named by a test, case, input table or band. Engine packages changed after that run and were not run again.

- satisfied: true
