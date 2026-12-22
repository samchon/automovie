# src/primitives/entity/vehicle/AutoMovieMotionTraffic.ts#AutoMovieMotionTraffic.street

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Lanes, vehicles, signals and crossings are one driven group. Following distance, braking at a red light and starting at the green are decided by the compiler's driver model.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The street is returned with its type and without any vehicle position.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

A car has to enter its lane at the authored place and go at the green, and a car on an unknown lane has to be refused at that lane. Several cars in a queue are not tested.
