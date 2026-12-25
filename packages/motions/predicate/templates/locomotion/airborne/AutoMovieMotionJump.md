# src/templates/locomotion/airborne/AutoMovieMotionJump.ts#AutoMovieMotionJump.jump

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One course declares the still, the optional step, the sinking, the push, the flight, the landing and the standing as named beats with their contacts and balance, so support and its passing are stated (`AutoMovieMotionJump.ts:55-88`).

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The builder shapes balance by hand from the dip: the hips go back by `0.8 * dips` and the chest ahead by `0.11 - 0.3 * dips` (`AutoMovieMotionJump.ts:69`, also the fixed landing places at `:73`). Declare the balance over the feet, which the compiler solves, or make those places authored inputs.

- satisfied: false

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`AutoMovieMotionJump.test.ts:7-72` inspects the declared statements, not a played result, and staged cases do not cover `dips`, `sinks`, `pushes`, `kicks` or `until`. Add SDK tests for step order, continuity at the joins and the effect of each option. The suite was not run in this review.

- satisfied: false

