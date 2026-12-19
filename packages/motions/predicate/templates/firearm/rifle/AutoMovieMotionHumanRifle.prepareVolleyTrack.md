# src/templates/firearm/rifle/AutoMovieMotionHumanRifle.ts#AutoMovieMotionHumanRifle.prepareVolleyTrack

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Declares the drum beats cue track, orders command track and seeded drawn misfire chance for a line volley; the compiler schedules beats, orders and samples failures.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Fills literal cue fields using defaults 120 bpm, zero drum start, meter, empty soldiers, zero misfire count and line-volley seed from the authored props, without timing the beats.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanRifle.prepareVolleyTrack: Declares the drum beats cue track, orders command track and seeded drawn misfire chance for a line volley; the compiler schedules beats, orders and samples failures. The public SDK test `packages/motions/src/templates/firearm/rifle/AutoMovieMotionHumanRifle.test.ts` ("rifle prepareVolleyTrack declares drum, orders and drawn misfires") requires a drum of 8 beats at 100 bpm, the authored orders as the command track, and a drawn misfire of one cap among soldiers `a` and `b` under seed `volley`. It reads the returned tracks only: no performance plays them, so it does not verify that exactly that many soldiers misfire.
