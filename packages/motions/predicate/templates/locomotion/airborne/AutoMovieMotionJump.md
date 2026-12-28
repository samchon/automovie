# src/templates/locomotion/airborne/AutoMovieMotionJump.ts#AutoMovieMotionJump.jump

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One course declares the still, the optional step, the sinking, the push, the flight, the landing and the standing as named beats with their contacts and balance, so support and its passing are stated (`AutoMovieMotionJump.ts:55-88`).

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`still`, `sinks`, `pushes`, `low` (crouch hips/chest), and `absorbed` (landing hips/chest) are required authored inputs of `IJump`; the builder shapes no crouch or landing counterbalance from a dip scalar.

`act` puts the moments and statements into one labelled group and changes none of them (`src/internal/statement/act.ts`, verified by `src/internal/statement/labelled.test.ts` and `packages/kinematics/src/internal/staging-reading/findEntry.labels.test.ts`). The compiler reads a caller's name in the caller's scope.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`AutoMovieMotionJump.test.ts` reads from the declaration which parts bear at each beat off both feet and off one, the bend of the free leg, the turns and when a foot that kicks sets out for the ground. The same file also plays `jump`. Broken: cases of that file failed in CI job 161680065583 on `33a710d4480`, and no passing run on the current revision is established.

- satisfied: false

