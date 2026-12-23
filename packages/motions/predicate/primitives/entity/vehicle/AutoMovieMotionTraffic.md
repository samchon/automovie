# src/primitives/entity/vehicle/AutoMovieMotionTraffic.ts#AutoMovieMotionTraffic.street

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Lanes, vehicles, signals and crossings are one driven group. Following distance, braking at a red light and starting at the green are decided by the compiler's driver model.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The street is returned with its type and without any vehicle position.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

Cars enter where and when they are told, stop behind the red line, keep at least a car's length apart in the queue, go at the green, and a car on a lane the street lacks is refused.

- satisfied: true
