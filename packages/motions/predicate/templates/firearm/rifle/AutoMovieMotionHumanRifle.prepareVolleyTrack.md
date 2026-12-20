# src/templates/firearm/rifle/AutoMovieMotionHumanRifle.ts#AutoMovieMotionHumanRifle.prepareVolleyTrack

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Declares a line volley's `drum` beat cue track, `commands` order cue track and shared `misfires` drawn chance record for consumption by each soldier's `fireRifle` action.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Packs authored `beats`, `orders`, optional `drumStart`, `meter`, `soldiers`, `misfireCount`, `seed` and cited 120 BPM quick-time default into pure cue-track and drawn-chance declarations; the compiler generates cue seconds and draws failing soldiers.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The runtime case `prepareVolleyTrack synchronizes line orders and draws only the named misfire` in `packages/motions/src/templates/firearm/rifle/AutoMovieMotionHumanRifle.test.ts` compiles a two-soldier volley with `AutoMovieMotionHumanRifle.prepareVolleyTrack` through `AutoMovieCompiler` and verifies synchronized `present` and `fire` timings plus soldier `a` misfiring without `break` while soldier `b` fires.
