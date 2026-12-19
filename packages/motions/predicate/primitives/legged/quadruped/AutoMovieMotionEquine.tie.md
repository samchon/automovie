# src/primitives/legged/quadruped/AutoMovieMotionEquine.ts#AutoMovieMotionEquine.tie

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns a hitch movement declaring the authored halter-hitch rope passes with start and end times; the compiler schedules and solves the rope passes.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Writes the fixed pass descriptors in order with the authored start and the authored or cited pass duration; AutoMovieMotionCompiler.hitch lays each pass window, so the primitive computes no time and solves no rope geometry or contact.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionEquine.tie: Returns a hitch movement declaring the authored halter-hitch rope passes with start and end times; the compiler schedules and solves the rope passes. The public SDK test `packages/motions/src/primitives/legged/quadruped/AutoMovieMotionEquine.test.ts` ("equine act tie declares a locked halter hitch with the authored passes") exercises `AutoMovieMotionEquine.tie` directly and asserts that equine act tie declares a locked halter hitch with the authored passes.
