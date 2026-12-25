# src/models/gym/AutoMovieArchetypeRack.ts#AutoMovieArchetypeRack.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The family declares its model and variants through the SDK from `colors`, `height`, `width`, `mass`, `post`, `hook`, `lip`, `barDiameter`, `pin`, `lowest`, `pitch`, `pins`, `hole`, `front` and 2 more. A review of the springs, cords, cloth, bends and formings in the source it reaches found no computed or stiff stand-in that breaks this clause.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

In `src/internal/load-models/createRack.ts:64`, a row computes that the hook on the lowest pin clears the floor. Blocked by static model design: `declareRack.ts` has no pin-selection joint (`hook-left`/`hook-right` are placed statically at `rest = lowest + pin * pitch`), so `{ type: "above", things: ["hook-left", "hook-right"] }` only checks the selected `pin`, not `lowest` when `pin > 0`. Repair requires adding a pin-height slider joint or testing `lowest` via a pin joint.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#feature-promise-test

`src/executable/cases/gymCases.ts` and `src/models/gym/AutoMovieArchetypeRack.test.ts` call it and passed in CI run 51805852049 at `5800ea4073`; the archetypes source it reaches is unchanged since. The case harness reads the model's mass, the ends of its finite joint travels and its sites. A faulty case or test expects the finding for an input it cannot honour, and each parameter is named by a test, case, input table or band. Engine packages changed after that run and were not run again.

- satisfied: true
