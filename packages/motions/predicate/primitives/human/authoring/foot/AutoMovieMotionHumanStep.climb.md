# src/primitives/human/authoring/foot/AutoMovieMotionHumanStep.ts#AutoMovieMotionHumanStep.climb

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares climbing a flight of stairs up or down one step at a time from the act's start as a stepClimb operation carrying the flight, foot pattern, lead foot, prop, rail and arrival for the Motion compiler.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The body wraps the authored props directly in the literal stepClimb record and calls no helper or geometric routine; stair placement and support resolution belong to the compiler.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanStep.climb declares: It declares climbing a flight of stairs up or down one step at a time from the act's start as a stepClimb operation carrying the flight, foot pattern, lead foot, prop, rail and arrival for the Motion compiler. The public SDK test packages/motions/src/primitives/human/authoring/foot/AutoMovieMotionHumanStep.test.ts ("AutoMovieMotionHumanStep declarations", "climb mounts a flight of stairs and ends on its last tread") compiles AutoMovieMotionHumanStep.climb, checks toeOff1 and treadContact3 events, both foot contacts, final rise, count refusal, and shared verdicts and determinism; the public feature cases terrain-climb-stairs-up, terrain-climb-stairs-down and terrain-climb-stairs-up-step-by-step exercise the climb outcomes and bounds.
