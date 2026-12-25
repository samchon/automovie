# src/templates/locomotion/walking/AutoMovieMotionRun.ts#AutoMovieMotionRun.parts

## @evidence .agents/skills/contracts/templates.md#primitive-composition

It returns loose beats, contacts and a halt for a course instead of one named group (`AutoMovieMotionRun.ts:112-186`). Make it internal; `run` and `runAndStop` are the actions.

- satisfied: false

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The beats are the authored footfalls with chosen arm swings and hip heights as data of the run; the lean toward the first step follows the authored step.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`AutoMovieMotionRun.test.ts:18-48` inspects the declared statements only and plays nothing. Unproven through the public SDK: the order of the footfalls, continuity, `lifts`, `leans`, `first` and `heels`. The suite was not run in this review.

- satisfied: false

# src/templates/locomotion/walking/AutoMovieMotionRun.ts#AutoMovieMotionRun.IParts.on

## @evidence .agents/skills/contracts/templates.md#primitive-composition

It returns the contacts of the last foot, not an action (`AutoMovieMotionRun.ts:176`). Make it internal with `parts`.

- satisfied: false

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

It places the authored parts of the last footfall.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

No test plays it through the public SDK. The suite was not run in this review.

- satisfied: false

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

# src/templates/locomotion/walking/AutoMovieMotionRun.ts#AutoMovieMotionRun.paced

## @evidence .agents/skills/contracts/templates.md#primitive-composition

It returns a list of footfalls, not a declaration (`AutoMovieMotionRun.ts:206-209`). Make it internal or let `steps` take lengths.

- satisfied: false

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

It adds the authored step lengths up.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

No SDK test uses it with assertions. The suite was not run in this review.

- satisfied: false

# src/templates/locomotion/walking/AutoMovieMotionRun.ts#AutoMovieMotionRun.lasts

## @evidence .agents/skills/contracts/templates.md#primitive-composition

It returns a bare number of seconds (`AutoMovieMotionRun.ts:212-214`). Callers should refer to the moments of the run; make it internal.

- satisfied: false

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

It sums the authored seconds and the usual lean.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

No test calls it. The suite was not run in this review.

- satisfied: false
