# src/primitives/human/authoring/foot/AutoMovieMotionHumanStep.ts#AutoMovieMotionHumanStep.prepareLocomote

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It returns a timed locomotion on its own clock by binding the stepLocomote operation from start to end and declaring a travel phase whose length references that operation for the Motion compiler.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The body only builds the stepLocomote declaration through the local locomote constructor and wraps it with a measureLocomote operation reference and literal fixed and event flags; no duration or path is calculated here, and the compiler computes the clock.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanStep.prepareLocomote declares: It returns a timed locomotion on its own clock by binding the stepLocomote operation from start to end and declaring a travel phase whose length references that operation for the Motion compiler. The public SDK test packages/motions/src/primitives/human/authoring/foot/AutoMovieMotionHumanStep.test.ts ("AutoMovieMotionHumanStep declarations", "prepareLocomote walks on its own clock as long as the route needs") compiles AutoMovieMotionHumanStep.prepareLocomote on firm and water media, checks the fixed travel clock, arrival, slower water duration, and shared verdicts and determinism; the public feature cases terrain-medium-walk-firm, terrain-medium-walk-water and terrain-medium-walk-sand verify the medium walks and bounds.
