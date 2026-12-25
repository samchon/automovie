# src/templates/activity/striking/AutoMovieMotionFight.ts#AutoMovieMotionFight.guard

## @evidence .agents/skills/contracts/templates.md#primitive-composition

`guard` returns one act that steps into the stance, raises both fists and keeps it.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

It chooses the left foot ahead when none is stated (`AutoMovieMotionFight.ts:75`) and fixes the beats, the hips and the fists' seconds in the function and in `fightCourse.ts:70` and `:84-95`, `fistRaised.ts:14` and `AutoMovieMotionFight.ts:191`. Required: take the foot, the places and the times as inputs.

- satisfied: false

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`AutoMovieMotionFight.test.ts:24-28` only checks that both leads are mirror images; the moments, the place of the fists and `ground` or `stood` are not observed. Required: play them against values derived from the inputs. The suite was not run in this review.

- satisfied: false

# src/templates/activity/striking/AutoMovieMotionFight.ts#AutoMovieMotionFight.strike

## @evidence .agents/skills/contracts/templates.md#primitive-composition

`strike` returns one act that steps into the guard, lands the blow out of it and comes back.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

It chooses the left foot, the ground and the default part of the partner and the table of speeds, distances, degrees and seconds of `BLOWS` (`AutoMovieMotionFight.ts:119-162`, `internal/fight/BLOWS.ts:10-45`), and the fixed `spread: 3` and `FINISH` (`AutoMovieMotionFight.ts:161`, `206`). Required: take these as inputs or let the compiler decide what is derived.

- satisfied: false

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`AutoMovieMotionFight.test.ts:30-34` plays `teep` at nobody and checks mirroring alone; other kinds, `against`, `speed` and the contact are not observed. Required: play them through the SDK. The suite was not run in this review.

- satisfied: false

# src/templates/activity/striking/AutoMovieMotionFight.ts#AutoMovieMotionFight.partner

## @evidence .agents/skills/contracts/templates.md#primitive-composition

`partner` returns one frame offset, not an action (`AutoMovieMotionFight.ts:175`). Required: move it out of the published motion templates or let an act take it.

- satisfied: false

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The distance is a chosen share of the leg for a partner of the same size (`AutoMovieMotionFight.ts:176`, `internal/fight/BLOWS.ts:10`). Required: state the distance from the author or the two bodies' sites.

- satisfied: false

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

No test calls `partner`. Required: play it through the SDK. The suite was not run in this review.

- satisfied: false
