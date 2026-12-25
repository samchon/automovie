# src/templates/locomotion/floor/AutoMovieMotionSeat.ts#AutoMovieMotionSeat.sit

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One course declares the lowering and the seating, the balance until the lowering and the seat contact from the sitting, with the feet throughout (`AutoMovieMotionSeat.ts:49-61`).

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The half-way place and the leaning are declared data of the action and the authored `leans`; nothing is solved from a body.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

No colocated test exists; `everydayCases.ts:96` sits with the default seconds. Unproven: `leans`, other `seconds`, `until`, other seat heights and the step order. The suite was not run in this review.

- satisfied: false

# src/templates/locomotion/floor/AutoMovieMotionSeat.ts#AutoMovieMotionSeat.rise

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One course declares the gathering, the rising and the standing with the passing of the support from the seat to the balance (`AutoMovieMotionSeat.ts:68-83`).

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The forward lean for gathering adds a fixed share to the authored `leans` as data of the action; nothing is solved from a body.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

No colocated test exists; `everydayCases.ts:97` rises with the default seconds. Unproven: `leans`, other `seconds`, the step order and continuity from the seat. The suite was not run in this review.

- satisfied: false
