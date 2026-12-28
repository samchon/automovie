# src/templates/locomotion/walking/AutoMovieMotionRun.ts#AutoMovieMotionRun.run

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One course declares the lean, each take-off, flight and landing with the contacts that bear and the balance until the lean.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

It only assembles the parts of the authored footfalls.

Each step states its own beats, its own contact and the frames of the footfall before it by their number, and no step is searched (`src/internal/locomotion/runHelpers.ts`).

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`AutoMovieMotionRun.test.ts` reads the declaration: the beats in order, what bears the runner at each of them on whole feet and in a sprint, the stated seconds, the clear feet of a flight and the first lean ahead, aside and on the spot. No play of a run is asserted.

- satisfied: false

# src/templates/locomotion/walking/AutoMovieMotionRun.ts#AutoMovieMotionRun.runAndStop

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One course declares the run followed by the slowing, the closing and the standing with their contacts and balance.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

It appends the fixed closing beats of the action to the authored footfalls.

Each step states its own beats, its own contact and the frames of the footfall before it by their number, and no step is searched (`src/internal/locomotion/runHelpers.ts`).

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`AutoMovieMotionRun.test.ts` reads the declaration of `runAndStop` for both first feet: the beats, the feet that bear at each of them, both whole feet at `stands`, and the second within which it stops. No play of a stop is asserted.

- satisfied: false

