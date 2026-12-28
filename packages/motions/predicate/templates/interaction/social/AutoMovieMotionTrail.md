# src/templates/interaction/social/AutoMovieMotionTrail.ts#AutoMovieMotionTrail.trail

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One group lays one lag over each follower of the authored chain for the authored time (`AutoMovieMotionTrail.ts:74-103`).

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Absent `factor` and `ramp` mean a full share and no fade, stated in the input. Each link names the coordinate before it in the authored chain; nothing is computed.

`act` puts the moments and statements into one labelled group and changes none of them (`src/internal/statement/act.ts`, verified by `src/internal/statement/labelled.test.ts` and `packages/kinematics/src/internal/staging-reading/findEntry.labels.test.ts`). The compiler reads a caller's name in the caller's scope.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`AutoMovieMotionTrail.test.ts` checks the emitted lag additions and plays `trail` through the SDK covering `factor`, `ramp`, per-link `delay` and `factor`, finite `lasts` end, and a 3-link coordinate chain. `AutoMovieMotionTrail.manner.test.ts` plays `trail` under a manner with drawn seeds and skill table values while keeping the outside body unchanged and required trailing lag and settling met.

- satisfied: true
