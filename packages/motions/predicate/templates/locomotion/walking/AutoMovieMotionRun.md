# src/templates/locomotion/walking/AutoMovieMotionRun.ts#AutoMovieMotionRun.run

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One course declares the lean, each take-off, flight and landing with the contacts that bear and the balance until the lean (`AutoMovieMotionRun.ts:189-194`).

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

It only assembles the parts of the authored footfalls.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

No test plays a run through the public SDK with assertions on order and continuity; only `runWay.ts` uses it. Unproven: the effect of `first`, `leans`, `lifts`, `swings`, `trunk` and `heels`. The suite was not run in this review.

- satisfied: false

# src/templates/locomotion/walking/AutoMovieMotionRun.ts#AutoMovieMotionRun.runAndStop

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One course declares the run followed by the slowing, the closing and the standing with their contacts and balance (`AutoMovieMotionRun.ts:197-203`).

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

It appends the fixed closing beats of the action to the authored footfalls.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

No SDK test asserts the stop, its continuity from the last landing or the standing. The suite was not run in this review.

- satisfied: false

