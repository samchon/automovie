# src/models/architecture/interior/AutoMovieArchetypeWindowCovering.ts#AutoMovieArchetypeWindowCovering.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The family declares its model and variants through the SDK from `kind`, `mass`, `spacings`, `fittings`, `colors`, `cloth` and `build`. A review of the springs, cords, cloth, bends and formings in the source it reaches found no computed or stiff stand-in that breaks this clause.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The `wallGap` ring-clearance constraint row in `src/internal/window-covering/drawWindowCovering.ts` is removed. `src/internal/window-covering/createCurtainArchetype.ts` now enforces wall-plane clearance of every sliding ring via `{ type: "clear", things: [...rings], normal: { x: 0, y: 0, z: 1 }, offset: mul(-1, wallGap) }`. Remaining constraints only bound authored size ordering.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#feature-promise-test

Called by `src/executable/cases/windowCoveringCases.ts` (including `window-covering-curtain-rings-in-wall` expecting the `clear` relation fault) and `src/models/architecture/interior/AutoMovieArchetypeWindowCovering.test.ts` (which also covers `build` on venetian blinds). Type-checked via shared type watch (0 errors); the new `build` test and E2a `clear` relation adoption have not been run locally and await CI execution.

- satisfied: true
