# src/templates/locomotion/floor/AutoMovieMotionSeat.ts#AutoMovieMotionSeat.sit

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One course declares the lowering and the seating, the balance until the lowering and the seat contact from the sitting, with the feet throughout (`AutoMovieMotionSeat.ts:49-61`).

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The half-way place and the leaning are declared data of the action and the authored `leans`; nothing is solved from a body.

`act` puts the moments and statements into one labelled group and changes none of them (`src/internal/statement/act.ts`, verified by `src/internal/statement/labelled.test.ts` and `packages/kinematics/src/internal/staging-reading/findEntry.labels.test.ts`). The compiler reads a caller's name in the caller's scope.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`floorSupports.test.ts` reads from the declaration that both feet bear throughout and the seat from the sitting on, and how far the chest is ahead of it. `AutoMovieMotionSeat.bodies.test.ts` plays `sit`. Broken: cases of that file failed in CI job 161680065583 on `33a710d4480`, and no passing run on the current revision is established.

- satisfied: false

# src/templates/locomotion/floor/AutoMovieMotionSeat.ts#AutoMovieMotionSeat.rise

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One course declares the gathering, the rising and the standing with the passing of the support from the seat to the balance (`AutoMovieMotionSeat.ts:68-83`).

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The forward leans for gathering and for rising are the required inputs `gatherLean` and `riseLean`; no value is added to them and nothing is solved from a body.

`act` puts the moments and statements into one labelled group and changes none of them (`src/internal/statement/act.ts`, verified by `src/internal/statement/labelled.test.ts` and `packages/kinematics/src/internal/staging-reading/findEntry.labels.test.ts`). The compiler reads a caller's name in the caller's scope.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`floorSupports.test.ts` reads from the declaration that the seat bears until the body has gathered itself and both feet throughout, and how the stated seconds are shared. `AutoMovieMotionSeat.bodies.test.ts` plays `rise`. Broken: cases of that file failed in CI job 161680065583 on `33a710d4480`, and no passing run on the current revision is established.

- satisfied: false
