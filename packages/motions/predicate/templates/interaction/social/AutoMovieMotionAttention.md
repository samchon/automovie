# src/templates/interaction/social/AutoMovieMotionAttention.ts#AutoMovieMotionAttention.eyes

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One group declares both eyes on the place with the arrival and the stay (`AutoMovieMotionAttention.ts:38-44`).

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Each eye is one look with a fixed small angle as data of the action; nothing is solved.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`AutoMovieMotionAttention.test.ts` plays `eyes` through the SDK covering `arrives`, `lasts`, `approach`, `rank`, tracking a moving target, and the finding for a target behind the eyes out of range. Local Vitest was not yet run per PR #7530 rules.

- satisfied: true

# src/templates/interaction/social/AutoMovieMotionAttention.ts#AutoMovieMotionAttention.attend

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One group declares the eyes, then the head after them, and an optional trailing carrier (`AutoMovieMotionAttention.ts:90-114`).

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`follows` and every field of `carrier` (`delay`, `factor`, `ramp`, `part`) are required authored inputs of `IAttend` (`AutoMovieMotionAttention.ts:44-112`); no default lag durations, factors, or carrier parts remain.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`AutoMovieMotionAttention.test.ts` and `AutoMovieMotionTrail.test.ts` check the declared carrier and play `attend` through the SDK, observing eyes arriving before head, `follows`, `lasts: 0`, `approach`, `rank`, and `carrier` lag. Local Vitest was not yet run per PR #7530 rules.

- satisfied: true

