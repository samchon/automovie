# src/templates/activity/striking/AutoMovieMotionFight.ts#AutoMovieMotionFight.guard

## @evidence .agents/skills/contracts/templates.md#primitive-composition

`guard` returns one act that steps into the stance, raises both fists and keeps it.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`lead`, `ground`, and `stance` (beat durations, stance offsets, hand-close arrival, and fist raise timing/offsets) are required authored inputs of `IGuard` (`AutoMovieMotionFight.ts:53-94`); no default lead foot, places, or durations remain.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`AutoMovieMotionFight.test.ts:24-28` only checks that both leads are mirror images; the moments, the place of the fists and `ground` or `stood` are not observed. Required: play them against values derived from the inputs. The suite was not run in this review.

- satisfied: false

# src/templates/activity/striking/AutoMovieMotionFight.ts#AutoMovieMotionFight.strike

## @evidence .agents/skills/contracts/templates.md#primitive-composition

`strike` returns one act that steps into the guard, lands the blow out of it and comes back.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`lead`, `ground`, `stance`, `blow`, `timing` (`winds`, `finish`, `settles`, `elbowSpread`, `push`, `sinks`, `hopTimes`, `kickTimes`), `against` (with explicit `on`), and `speed` are required authored inputs of `IStrike` (`AutoMovieMotionFight.ts:99-192`); no hidden table lookup, default partner part, or hardcoded spread/finish durations remain.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`AutoMovieMotionFight.test.ts:30-34` plays `teep` at nobody and checks mirroring alone; other kinds, `against`, `speed` and the contact are not observed. Required: play them through the SDK. The suite was not run in this review.

- satisfied: false

