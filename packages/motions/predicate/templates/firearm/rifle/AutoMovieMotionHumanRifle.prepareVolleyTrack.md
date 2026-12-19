# src/templates/firearm/rifle/AutoMovieMotionHumanRifle.ts#AutoMovieMotionHumanRifle.prepareVolleyTrack

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Declares the drum beats cue track, orders command track and seeded drawn misfire chance for a line volley; the compiler schedules beats, orders and samples failures.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Fills literal cue fields using defaults 120 bpm, zero drum start, meter, empty soldiers, zero misfire count and line-volley seed from the authored props, without timing the beats.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanRifle.prepareVolleyTrack: Declares the drum beats cue track, orders command track and seeded drawn misfire chance for a line volley; the compiler schedules beats, orders and samples failures. The feature case `rifle-volley` in `packages/motions/src/executable/cases/feature/rifleFeatures.ts` plays the returned tracks as the performance's `drum` and `commands` cues, with two soldiers who each present on the word `present` (second 4) and press `fireRifle` on the word `fire` (second 6) with the returned chance as its outcome; the chance names soldier `a` alone and fails one cap. It requires `a` to publish `misfire` after `presented` and `b`, whom the chance does not name, to publish `break` after `presented`, and requires `a`'s `presented` no earlier than second 4 and `a`'s `misfire` and `b`'s `break` no earlier than second 6. No promise reads the drum's beat seconds, and no case draws a count smaller than the soldiers it names.
