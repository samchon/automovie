# src/templates/interaction/social/AutoMovieMotionTrail.ts#AutoMovieMotionTrail.trail

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One group lays one lag over each follower of the authored chain for the authored time (`AutoMovieMotionTrail.ts:71-95`).

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Absent `factor` and `ramp` mean a full share and no fade, stated in the input; nothing is computed.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`AutoMovieMotionTrail.test.ts` checks the emitted lag additions and plays `trail` through the SDK covering `factor`, `ramp`, per-link `delay` and `factor`, finite `lasts` end, and a 3-link coordinate chain. Local Vitest was not yet run per PR #7530 rules.

- satisfied: true
