# src/templates/locomotion/terrain/AutoMovieMotionHumanTerrain.ts#AutoMovieMotionHumanTerrain.mediumWalk

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Bind the path and its media to a stepLocomote operand.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Template `AutoMovieMotionHumanTerrain.mediumWalk` forwards `[...(via ?? []), to]` and environmental medium fields into `Step.prepareLocomote({ ...p, mode: 'walk', path })`, leaving drag, buoyancy, sinkage and footfalls to the compiler.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanTerrain.test.ts checks the order of the waypoint and destination.

