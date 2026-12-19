# src/primitives/legged/quadruped/AutoMovieMotionEquine.ts#AutoMovieMotionEquine.rise

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns a legged-pose declaration rising from a side or the chest to a square stand; the compiler solves the rising posture.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Creates literal shoulder keys with optional lie-side start, midpoint lie time and end stand from the authored instants and side, without fitting legs.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionEquine.rise: Returns a legged-pose declaration rising from a side or the chest to a square stand; the compiler solves the rising posture. The public SDK test `packages/motions/src/primitives/legged/quadruped/AutoMovieMotionEquine.test.ts` ("equine act %s compiles over its authored phases", row `rise`) exercises `AutoMovieMotionEquine.rise` directly and asserts that equine act rise compiles over its authored phases.
