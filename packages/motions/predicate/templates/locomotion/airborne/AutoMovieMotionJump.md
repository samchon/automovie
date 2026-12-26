# src/templates/locomotion/airborne/AutoMovieMotionJump.ts#AutoMovieMotionJump.jump

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One course declares the still, the optional step, the sinking, the push, the flight, the landing and the standing as named beats with their contacts and balance, so support and its passing are stated (`AutoMovieMotionJump.ts:55-88`).

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`still`, `sinks`, `pushes`, `low` (crouch hips/chest), and `absorbed` (landing hips/chest) are required authored inputs of `IJump` (`AutoMovieMotionJump.ts:24-44,62-84`); the builder shapes no crouch or landing counterbalance from a dip scalar.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`AutoMovieMotionJump.test.ts` checks structural declarations and plays `jump` through the SDK, observing step order, join continuity, `sinks`, `pushes`, `low`/`absorbed`, `kicks`, and `until`. Local Vitest was not yet run per PR #7530 rules.

- satisfied: true

