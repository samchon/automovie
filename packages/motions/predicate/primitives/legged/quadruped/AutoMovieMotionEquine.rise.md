# src/primitives/legged/quadruped/AutoMovieMotionEquine.ts#AutoMovieMotionEquine.rise

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns a legged-pose declaration rising from a side or the chest to a square stand; the compiler solves the rising posture.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Declares one span from the authored start to the authored end with posture keys at its shares: an optional lie-side start, the chest at the middle and the stand at the end; AutoMovieMotionCompiler.leggedSpans lays the key times, so the primitive computes no time and fits no legs.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionEquine.rise: Returns a legged-pose declaration rising from a side or the chest to a square stand; the compiler solves the rising posture. The public SDK test `packages/motions/src/primitives/legged/quadruped/AutoMovieMotionEquine.test.ts` ("equine act %s compiles over its authored phases", row `rise`) exercises `AutoMovieMotionEquine.rise` directly and asserts that equine act rise compiles over its authored phases.
