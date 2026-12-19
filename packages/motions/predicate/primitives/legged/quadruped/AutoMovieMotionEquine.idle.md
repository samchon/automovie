# src/primitives/legged/quadruped/AutoMovieMotionEquine.ts#AutoMovieMotionEquine.idle

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns a recurring movement declaration whose emergent states follow the supplied feet and habitual acts; the compiler schedules the idle behaviour.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Maps EQUINE_STANDING_CHAIN states to chain records with authored feet and enumerates the supplied acts into an often-list using cited EQUINE_HABITS, without simulating transitions.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionEquine.idle: Returns a recurring movement declaration whose emergent states follow the supplied feet and habitual acts; the compiler schedules the idle behaviour. The public SDK test `packages/motions/src/primitives/legged/quadruped/AutoMovieMotionEquine.test.ts` ("equine act idle compiles recurring habits over its window") exercises `AutoMovieMotionEquine.idle` directly and asserts that equine act idle compiles recurring habits over its window.
