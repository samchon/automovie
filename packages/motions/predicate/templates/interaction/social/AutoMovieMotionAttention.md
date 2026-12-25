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

`follows` and every field of `carrier` (`delay`, `factor`, `ramp`, `part`) are required authored inputs of `IAttend` (`AutoMovieMotionAttention.ts:44-112`); no default lag durations, factors, or carrier parts remain.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`AutoMovieMotionTrail.test.ts:59-89` checks the declared carrier only. Unproven through the SDK: that the eyes arrive before the head, `follows`, `lasts: 0`, `approach`, `rank` and the carrier. The suite was not run in this review.

- satisfied: false

