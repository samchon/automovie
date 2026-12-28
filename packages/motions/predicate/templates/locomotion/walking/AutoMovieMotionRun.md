# src/templates/locomotion/walking/AutoMovieMotionRun.ts#AutoMovieMotionRun.run

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One course declares the lean, each take-off, flight and landing with the contacts that bear and the balance until the lean.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Each step states its own beats, its own contact and the frames of the footfall before it by their number, and no step is searched. The first lean is one `shifted` place along the authored `x` and `z` of the first step, so none of them is compared (`40ab8268089`, `src/internal/locomotion/runHelpers.ts:98-111`). An absent flight or chest turn, stated as 0, only leaves its statement out.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`AutoMovieMotionRun.test.ts` reads the declaration: the beats in order, what bears the runner at each of them on whole feet and in a sprint, the stated seconds, the clear feet of a flight and the first lean, and "a sprint flies from pad to pad with both feet clear of the floor" plays `run`. Broken: no case plays `run` under a manner, and both plays of the sprint failed in CI job 161680065583 on `33a710d4480`.

- satisfied: false

# src/templates/locomotion/walking/AutoMovieMotionRun.ts#AutoMovieMotionRun.runAndStop

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One course declares the run followed by the slowing, the closing and the standing with their contacts and balance.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

It appends the fixed closing beats of the action to the authored footfalls. The run that it closes compares none of the authored `x` and `z` (`40ab8268089`).

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`AutoMovieMotionRun.test.ts` reads the declaration of `runAndStop` for both first feet: the beats, the feet that bear at each of them, both whole feet at `stands`, and the second within which it stops, and "a run landing on the … foot stops on both feet" plays `runAndStop`. Broken: no case plays `runAndStop` under a manner, and four of the plays failed in CI job 161680065583 on `33a710d4480`: the landing on the left foot after 1 step and on the right foot after 1 and 3 steps without a ground, and on the right foot after 3 steps with one.

- satisfied: false

