# src/models/architecture/interior/AutoMovieArchetypeWindowCovering.ts#AutoMovieArchetypeWindowCovering.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The family declares its model and variants through the SDK from `kind`, `mass`, `spacings`, `fittings`, `colors`, `cloth` and `build`. A review of the springs, cords, cloth, bends and formings in the source it reaches found no computed or stiff stand-in that breaks this clause.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

In `src/internal/window-covering/drawWindowCovering.ts:152-155`, a row computes that the sliding rings clear the wall. Engine-blocked: the backing wall is a room plane (`z = 0`), not a part of the model, and `packages/geometry/src/internal/model-relation/checkModelRelations.ts` supports only `above` (`y >= 0`) and part-to-part `apart`/`inside`/`on` with no wall-plane clearance relation. Repair requires a plane-clearance relation in `IAutoMovieModelRelation`.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#feature-promise-test

Called by `src/executable/cases/windowCoveringCases.ts` and `src/models/architecture/interior/AutoMovieArchetypeWindowCovering.test.ts` (which now also covers `build` on venetian blinds: `fitting`, `inset`, `ladder`, `ladderCord`, `tassel` and a small-`fitting` fault). Type-checked via shared type watch (0 errors); the newly added `build` test has not been run locally and awaits CI execution.

- satisfied: true
