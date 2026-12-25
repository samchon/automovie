# src/models/animals/equid/AutoMovieArchetypeHalter.ts#AutoMovieArchetypeHalter.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

In `src/internal/tack/declareHalter.ts`, `AutoMovieArchetypeHalter.create` accepts an optional measured `sheet` and declares all crown, noseband and cheek strap parts as yielding leather sheets via `sheetOf` (carrying `buckle` on `crown-dorsal`). Standalone `Halter` has no host head part in the model for `{ type: "strap", round }`.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

No expression in the 11 source files it reaches was found to compute mass, support, clearance, fit or placement. Their arithmetic composes authored sizes.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#feature-promise-test

`src/executable/cases/halterCases.ts` calls it and passed in CI run 51805852049 at `5800ea4073`; the archetypes source it reaches is unchanged since. The case harness reads the model's mass, the ends of its finite joint travels and its sites. A faulty case or test expects the finding for an input it cannot honour, and each parameter is named by a test, case, input table or band. Engine packages changed after that run and were not run again.

- satisfied: true
