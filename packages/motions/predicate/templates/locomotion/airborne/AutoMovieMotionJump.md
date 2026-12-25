# src/templates/locomotion/airborne/AutoMovieMotionJump.ts#AutoMovieMotionJump.jump

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One course declares the still, the optional step, the sinking, the push, the flight, the landing and the standing as named beats with their contacts and balance, so support and its passing are stated (`AutoMovieMotionJump.ts:55-88`).

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`still`, `sinks`, `pushes`, `low` (crouch hips/chest), and `absorbed` (landing hips/chest) are required authored inputs of `IJump` (`AutoMovieMotionJump.ts:24-44,62-84`); the builder shapes no crouch or landing counterbalance from a dip scalar.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`AutoMovieMotionJump.test.ts:7-72` inspects the declared statements, not a played result, and staged cases do not cover `dips`, `sinks`, `pushes`, `kicks` or `until`. Add SDK tests for step order, continuity at the joins and the effect of each option. The suite was not run in this review.

- satisfied: false

