# src/templates/locomotion/floor/AutoMovieMotionSeat.ts#AutoMovieMotionSeat.sit

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One course declares the lowering and the seating, the balance until the lowering and the seat contact from the sitting, with the feet throughout (`AutoMovieMotionSeat.ts:49-61`).

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The half-way place and the leaning are declared data of the action and the authored `leans`; nothing is solved from a body.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`AutoMovieMotionSeat.test.ts` plays `sit` through the SDK at multiple seat heights with `leans`, custom `seconds`, and `until`, asserting beat order, seated height, and join continuity. Local Vitest was not yet run per PR #7530 rules.

- satisfied: true

# src/templates/locomotion/floor/AutoMovieMotionSeat.ts#AutoMovieMotionSeat.rise

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One course declares the gathering, the rising and the standing with the passing of the support from the seat to the balance (`AutoMovieMotionSeat.ts:68-83`).

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The forward lean for gathering adds a fixed share to the authored `leans` as data of the action; nothing is solved from a body.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`AutoMovieMotionSeat.test.ts` plays `rise` through the SDK with `leans` and custom `seconds`, asserting `gathers -> rises -> stands` order, standing recovery, and continuity from the seat. Local Vitest was not yet run per PR #7530 rules.

- satisfied: true
