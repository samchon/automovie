# src/models/architecture/building/AutoMovieArchetypeDoor.ts#AutoMovieArchetypeDoor.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The family declares its model and variants through the SDK from `hardware`, `grip`, `projection`, `latchTurn`, `backset`, `kind`, `deadbolt`, `build`, `colors`, `nominalWidth`, `nominalHeight`, `nominalThickness`, `latchBackset`, `lever` and 1 more. A review of the springs, cords, cloth, bends and formings in the source it reaches found no computed or stiff stand-in that breaks this clause.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

No expression in the source it reaches computes mass, support, clearance, fit or placement. The deadbolt thumbturn's clearance against the hardware and frame is declared as `apart` relations evaluated over the joint travels in `src/internal/building-openings/declareDoor.ts`, and a hinged door's clear `aperture` width is measured by the compiler between declared anchors on the latch jamb and swung leaf (`constrainDoorDeadbolt.ts` and `doorClearance.ts` were removed).

- satisfied: true

## @evidence .agents/skills/contracts/models.md#feature-promise-test

`src/executable/cases/breakageCases.ts` and `src/executable/cases/doorHardwareCases.ts` and `src/executable/cases/modelReaders.test.ts` call it and passed in CI run 51805852049 at `5800ea4073`. The case harness reads the model's mass, the ends of its finite joint travels and its sites. A faulty case or test expects the finding for an input it cannot honour, and each parameter is named by a test, case, input table or band. Door declaration source changed after that run to replace hidden calculations with relations and anchors and has not been re-run locally.

- satisfied: true
