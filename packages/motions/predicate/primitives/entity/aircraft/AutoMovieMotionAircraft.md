# src/primitives/entity/aircraft/AutoMovieMotionAircraft.ts#AutoMovieMotionAircraft.flight

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

An entity on a `flight` course with an optional propeller rate. The outcome is the authored legs flown within their limits; the compiler finds the bank, the path between legs and the propeller's angle.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The model, the start, the legs, the limits and the propeller's rates are parameters. The propeller turns about the body's forward axis.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The test beside the file takes the stock aircraft off the runway. A gliding or landing course has no test of its own.

# src/primitives/entity/aircraft/AutoMovieMotionAircraft.ts#AutoMovieMotionAircraft.along

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

An entity on a timed `trajectory` course with an optional propeller rate. The compiler finds the attitude from the path.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The model, the trajectory and the propeller's rates are parameters.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The test beside the file carries the aircraft along its trajectory at the propeller's cruise speed.
