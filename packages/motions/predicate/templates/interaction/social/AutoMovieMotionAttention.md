# src/templates/interaction/social/AutoMovieMotionAttention.ts#AutoMovieMotionAttention.eyes

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One group declares both eyes on the place with the arrival and the stay (`AutoMovieMotionAttention.ts:38-44`).

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Each eye is one look with a fixed small angle as data of the action; nothing is solved.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`AutoMovieMotionAttention.test.ts` reads from the declaration that both eyes point at the target within a degree by their own joints. No small case plays a look of the eyes.

- satisfied: false

# src/templates/interaction/social/AutoMovieMotionAttention.ts#AutoMovieMotionAttention.attend

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One group declares the eyes, then the head after them, and an optional trailing carrier (`AutoMovieMotionAttention.ts:90-114`).

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`follows` and every field of `carrier` (`delay`, `factor`, `ramp`, `part`) are required authored inputs of `IAttend` (`AutoMovieMotionAttention.ts:44-112`); no default lag durations, factors, or carrier parts remain.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`AutoMovieMotionAttention.test.ts` reads from the declaration that the head follows the eyes, that a carrier trails the head about both axes and when a glance ends. `AutoMovieMotionTrail.test.ts` plays the trail alone. No small case plays the whole look.

- satisfied: false

