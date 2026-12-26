# src/templates/locomotion/walking/AutoMovieMotionRun.ts#AutoMovieMotionRun.run

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One course declares the lean, each take-off, flight and landing with the contacts that bear and the balance until the lean (`AutoMovieMotionRun.ts:189-194`).

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

It only assembles the parts of the authored footfalls.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`AutoMovieMotionRun.test.ts` plays `run` through the SDK covering `first`, `leans`, `lifts`, `swings`, `trunk`, `heels`, beat order, flight clearance, and landing join continuity. Local Vitest was not yet run per PR #7530 rules.

- satisfied: true

# src/templates/locomotion/walking/AutoMovieMotionRun.ts#AutoMovieMotionRun.runAndStop

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One course declares the run followed by the slowing, the closing and the standing with their contacts and balance (`AutoMovieMotionRun.ts:197-203`).

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

It appends the fixed closing beats of the action to the authored footfalls.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`AutoMovieMotionRun.test.ts` plays `runAndStop` through the SDK and asserts the stop duration, continuity from the last landing into deceleration, and grounded standing at `stands`. Local Vitest was not yet run per PR #7530 rules.

- satisfied: true

