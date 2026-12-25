# src/templates/locomotion/walking/AutoMovieMotionAnimal.ts#AutoMovieMotionAnimal.does

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One group declares the beats of the act with the way of the trunk, the feet that stand, slide or are raised, the resting sites and the joint bends (`AutoMovieMotionAnimal.ts:97-204`).

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Absent `feet` become the four feet of the archetype quadrupeds (`AutoMovieMotionAnimal.ts:99`, `227`), a default policy that fits one family of bodies. Require `feet`, or let a named row state them as its own data.

- satisfied: false

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`AutoMovieMotionAnimal.test.ts:26-80` inspects the declared statements only; no test plays the act through the public SDK, and `mirrored` is not observed. Add SDK tests for the order, the joins, the whole act and each option. The suite was not run in this review.

- satisfied: false

# src/templates/locomotion/walking/AutoMovieMotionAnimal.ts#AutoMovieMotionAnimal.gait

## @evidence .agents/skills/contracts/templates.md#primitive-composition

It declares no action and returns loose numbers for `AutoMovieMotionLegs.go` (`AutoMovieMotionAnimal.ts:218-221`), although a public motion function returns only declarations and references. Make it internal, or let `go` take the gait and the size.

- satisfied: false

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

It multiplies the shares of the named or authored row by the authored `size` and declares a pendulum period for the compiler.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`AutoMovieMotionAnimal.test.ts:17-24` checks the returned numbers only; no test plays a gait made by it through the public SDK in this review's reading of the unit tests. Add an SDK test of the gait it describes. The suite was not run in this review.

- satisfied: false

# src/templates/locomotion/walking/AutoMovieMotionAnimal.ts#AutoMovieMotionAnimal.lasts

## @evidence .agents/skills/contracts/templates.md#primitive-composition

It returns a bare number of seconds instead of a declaration (`AutoMovieMotionAnimal.ts:207-209`). Callers should refer to the moment `<id>/end`; make it internal.

- satisfied: false

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

It sums the authored seconds of the beats of the row.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

No test calls it; `beastAct.ts` uses it to size a case. The suite was not run in this review.

- satisfied: false
