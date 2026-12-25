# src/models/vehicles/water/AutoMovieArchetypeDinghy.ts#AutoMovieArchetypeDinghy.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The family declares its model and variants through the SDK from `build`, `colors`, `mass` and `jib`. A review of the springs, cords, cloth, bends and formings in the source it reaches found no computed or stiff stand-in that breaks this clause.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

In `src/internal/watercraft-geometry/drawDinghy.ts` and `createDinghyArchetype.ts`, the hand-written boom-over-daggerboard constraint row is removed and replaced by `{ type: "apart", things: ["boom-beam"], from: ["daggerboard"] }` checked by the compiler over both joints.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#feature-promise-test

`src/executable/cases/dinghyCases.ts` and `src/executable/cases/waterCraftModels.test.ts` and `src/executable/cases/vehicleColors.test.ts` call it and passed in CI run 51805852049 at `5800ea4073`; the archetypes source it reaches is unchanged since. The case harness reads the model's mass, the ends of its finite joint travels and its sites. A faulty case or test expects the finding for an input it cannot honour, and each parameter is named by a test, case, input table or band. Engine packages changed after that run and were not run again.

- satisfied: true
