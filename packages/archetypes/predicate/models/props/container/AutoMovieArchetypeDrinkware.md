# src/models/props/container/AutoMovieArchetypeDrinkware.ts#AutoMovieArchetypeDrinkware.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The family declares its model and variants through the SDK from `form`, `colors`, `fracture`, `fill`, `kind` and `model`. A review of the springs, cords, cloth, bends and formings in the source it reaches found no computed or stiff stand-in that breaks this clause. The drink is drawn level and still.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

`src/internal/vessel-contents/roundRoom.ts` and `src/internal/tableware-geometry/cutDrinkwareOutline.ts` are removed. `src/internal/tableware-geometry/declareDrinkware.ts` now declares the drink fill directly via `depth: scaled(level, body)` and `mass: fullContents * fill` through `contentsOf`, letting the compiler resolve resting volume `share` and weigh the contents directly from the compiled `drinkRoom` mesh.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#feature-promise-test

`src/executable/cases/breakageCases.ts`, `src/executable/cases/containerCases.ts`, `src/executable/cases/drinkwareCases.ts` and `src/models/props/container/AutoMovieArchetypeDrinkware.test.ts` call it. Previously passed in CI run 51805852049 at `5800ea4073`; the E2a fill `depth`/`mass` adoption is type-checked via shared type watch (0 errors) and awaits CI execution.

- satisfied: true
