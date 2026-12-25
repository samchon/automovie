# src/templates/interaction/social/AutoMovieMotionTrail.ts#AutoMovieMotionTrail.trail

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One group lays one lag over each follower of the authored chain for the authored time (`AutoMovieMotionTrail.ts:71-95`).

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Absent `factor` and `ramp` mean a full share and no fade, stated in the input; nothing is computed.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`AutoMovieMotionTrail.test.ts:91-124` plays one link and observes that it trails. Unproven: the effect of `factor`, `ramp`, a per-link `delay` or `factor`, a finite `lasts` end and a longer chain. The suite was not run in this review.

- satisfied: false
