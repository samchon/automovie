# src/templates/firearm/rifle/AutoMovieMotionHumanRifle.ts#AutoMovieMotionHumanRifle.prepareVolleyTrack

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Declares the drum beats cue track, orders command track and seeded drawn misfire chance for a line volley; the compiler schedules beats, orders and samples failures.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Fills literal cue fields using defaults 120 bpm, zero drum start, meter, empty soldiers, zero misfire count and line-volley seed from the authored props, without timing the beats.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The source function `AutoMovieMotionHumanRifle.prepareVolleyTrack` keeps its promise: Declares the drum beats cue track, orders command track and seeded drawn misfire chance for a line volley; the compiler schedules beats, orders and samples failures. The namespace SDK cases in `packages/motions/src/executable/cases/feature/rifleFeatures.ts` (rifle-make-ready, rifle-present, rifle-fire) exercise the shared template behavior and motion bounds of joint limits, clearance, continuity and determinism; no dedicated case yet drives this function's own options.
