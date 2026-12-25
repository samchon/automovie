# src/templates/interaction/social/AutoMovieMotionAttention.ts#AutoMovieMotionAttention.eyes

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One group declares both eyes on the place with the arrival and the stay (`AutoMovieMotionAttention.ts:38-44`).

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Each eye is one look with a fixed small angle as data of the action; nothing is solved.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

No colocated test calls it; staged cases play it. Unproven: `arrives`, `lasts`, `approach`, `rank`, the following of a moving target and the finding for a place out of range. The suite was not run in this review.

- satisfied: false

# src/templates/interaction/social/AutoMovieMotionAttention.ts#AutoMovieMotionAttention.attend

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One group declares the eyes, then the head after them, and an optional trailing carrier (`AutoMovieMotionAttention.ts:90-114`).

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

An absent `follows` becomes 0.2 s and the carrier takes `delay` 0.12 s, `factor` 0.35 and `ramp` 0.1 s (`AutoMovieMotionAttention.ts:92`, `106-108`), physical durations and a share chosen by the builder. Require them, or give them as sourced inputs.

- satisfied: false

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`AutoMovieMotionTrail.test.ts:59-89` checks the declared carrier only. Unproven through the SDK: that the eyes arrive before the head, `follows`, `lasts: 0`, `approach`, `rank` and the carrier. The suite was not run in this review.

- satisfied: false

# src/templates/interaction/social/AutoMovieMotionAttention.ts#AutoMovieMotionAttention.parts

## @evidence .agents/skills/contracts/templates.md#primitive-composition

It returns look declarations without identity for another act instead of one group (`AutoMovieMotionAttention.ts:117-123`). Make it internal to the acts that take looks.

- satisfied: false

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

It names the head and both eyes on the authored place.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

No colocated test calls it. The suite was not run in this review.

- satisfied: false
