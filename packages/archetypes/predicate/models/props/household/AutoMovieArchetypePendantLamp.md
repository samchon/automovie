# src/models/props/household/AutoMovieArchetypePendantLamp.ts#AutoMovieArchetypePendantLamp.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The family declares its model and variants through the SDK from `size`, `height`, `shade`, `cord`, `wire`, `wall`, `sway`, `mass` and `colors`. A review of the springs, cords, cloth, bends and formings in the source it reaches found no computed or stiff stand-in that breaks this clause.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

In `src/internal/practical-lighting/createPendantLampArchetype.ts:55-83`, `swayDrop`, `swayRise` and their row compute the farthest swing's clearance under the ceiling. Engine-blocked: the ceiling is a room plane (`y = 0` above the hanging shade), not a part of the model, and `packages/geometry/src/internal/model-relation/checkModelRelations.ts` supports only `above` (`y >= 0`), with no `below`/ceiling-plane clearance relation. Repair requires a ceiling/plane clearance relation in `IAutoMovieModelRelation`.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#feature-promise-test

`src/executable/cases/furnishingCases.ts` and `src/models/props/household/AutoMovieArchetypeLight.test.ts` call it and passed in CI run 51805852049 at `5800ea4073`; the archetypes source it reaches is unchanged since. The case harness reads the model's mass, the ends of its finite joint travels and its sites. A faulty case or test expects the finding for an input it cannot honour, and each parameter is named by a test, case, input table or band. Engine packages changed after that run and were not run again.

- satisfied: true
