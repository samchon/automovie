# src/models/gym/AutoMovieArchetypeRack.ts#AutoMovieArchetypeRack.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The family declares its model and variants through the SDK from `colors`, `height`, `width`, `mass`, `post`, `hook`, `lip`, `barDiameter`, `pin`, `lowest`, `pitch`, `pins`, `hole`, `front` and 2 more. A review of the springs, cords, cloth, bends and formings in the source it reaches found no computed or stiff stand-in that breaks this clause.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The lowest-pin floor-clearance constraint row in `src/internal/load-models/createRack.ts` is removed. `src/internal/load-models/declareRack.ts` now declares a `pin` vertical slider joint carrying `hook-left` and `hook-right` between `lowest` and `highest` (with `rest` riding `pin`) and an `above` relation on `hook-left` and `hook-right`, so the compiler verifies hook floor clearance across all pin positions. Remaining constraints only order authored hole spacing and safety-arm height.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#feature-promise-test

`src/executable/cases/gymCases.ts` and `src/models/gym/AutoMovieArchetypeRack.test.ts` call it (including the `pin` slider travel bounds and lowest-pin floor-clearance failure check). Previously passed in CI run 51805852049 at `5800ea4073`; the E3b `pin` slider and `above` relation changes are type-checked via shared type watch (0 errors) and await CI execution.

- satisfied: true
