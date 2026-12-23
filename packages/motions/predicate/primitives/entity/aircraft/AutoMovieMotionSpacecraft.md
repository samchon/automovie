# src/primitives/entity/aircraft/AutoMovieMotionSpacecraft.ts#AutoMovieMotionSpacecraft.orbit

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

An entity on an `orbit` course entered by classical elements. The compiler finds its place at every second.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The model, the elements, the epoch and the central body's pull are parameters.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The test beside the file asks for the radial distance of the authored elements during the coast.

# src/primitives/entity/aircraft/AutoMovieMotionSpacecraft.ts#AutoMovieMotionSpacecraft.orbitFromState

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

An entity on an `orbit` course entered by a position and a velocity. The compiler finds the orbit they enter.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The model, the state, the epoch and the central body's pull are parameters.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The test beside the file asks for the coast that the authored entry state gives.

# src/primitives/entity/aircraft/AutoMovieMotionSpacecraft.ts#AutoMovieMotionSpacecraft.launch

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

An entity on an `ascent` course. The compiler flies the stages, the pitch-over at one degree a second and the gravity turn.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The model, the pad, the clock, the stages and the pitch-over are handed on.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

It leaves the pad at its ignition, stands upright until the pitch-over, leans 2.75 degrees after 2.75 s of it and at least the authored 15 degrees after its end, all toward the heading. One stage is played; the coast to a second one and the payload are not.

- satisfied: false

# src/primitives/entity/aircraft/AutoMovieMotionSpacecraft.ts#AutoMovieMotionSpacecraft.land

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

An entity on a `states` course from the burn's start to the pad under uniform gravity. The compiler finds the thrust within its limits.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The entry state, the pad, both times, the sink speed, the thrust limits, the tilt and gravity are parameters. The touchdown velocity points straight down.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The test beside the file asks for the craft on its pad at touchdown.

# src/primitives/entity/aircraft/AutoMovieMotionSpacecraft.ts#AutoMovieMotionSpacecraft.slew

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

An entity on a `states` course between two attitudes at one place. The compiler finds how long the turn takes and its speeds.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The place, both attitudes, the start and the limits of rate, acceleration and jerk are parameters.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The test beside the file asks for a turn in place from one attitude to the other.

# src/primitives/entity/aircraft/AutoMovieMotionSpacecraft.ts#AutoMovieMotionSpacecraft.dock

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

An entity on a `states` course in the target's orbital frame: the departure, the mouth of the corridor and the contact. The compiler finds the drift between them.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The target's rate, the departure, the port with its axis, the corridor, the closing speed and the three times are parameters.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The test beside the file asks that the craft reaches the port at contact along the approach axis.
