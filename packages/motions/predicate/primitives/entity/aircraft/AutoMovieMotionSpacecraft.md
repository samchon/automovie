# src/primitives/entity/aircraft/AutoMovieMotionSpacecraft.ts#AutoMovieMotionSpacecraft.orbit

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

An entity on an `orbit` course entered by classical elements. The compiler finds its place at every second.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The model, the elements, the epoch and the central body's pull are parameters.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

A circular orbit keeps its radius in its plane, and an upright ellipse swings from its nearest to its farthest distance in half its period.

- satisfied: true

# src/primitives/entity/aircraft/AutoMovieMotionSpacecraft.ts#AutoMovieMotionSpacecraft.orbitFromState

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

An entity on an `orbit` course entered by a position and a velocity. The compiler finds the orbit they enter.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The model, the state, the epoch and the central body's pull are parameters.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

A circular entry stays on its circle, a faster one opens to the ellipse of its energy and is at the far end after half its period, and an entry at the centre is refused.

- satisfied: true

# src/primitives/entity/aircraft/AutoMovieMotionSpacecraft.ts#AutoMovieMotionSpacecraft.launch

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

An entity on an `ascent` course. The compiler flies the stages, the pitch-over at one degree a second and the gravity turn.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The model, the pad, the clock, the stages and the pitch-over are handed on.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

It leaves the pad at its ignition, stands upright until the pitch-over, leans by one degree a second toward its heading and at least the authored angle after it. With a second stage on top it climbs slower and flies on to the end of both, and no stage at all is refused.

- satisfied: true

# src/primitives/entity/aircraft/AutoMovieMotionSpacecraft.ts#AutoMovieMotionSpacecraft.land

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

An entity on a `states` course from the burn's start to the pad under uniform gravity. The compiler finds the thrust within its limits. The pad is a point of the world, so a pad that moves cannot be named; the `@todo` at `pad` waits for states in a named frame.

- satisfied: false

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The entry state, the pad, both times, the sink speed, the thrust limits, the tilt and gravity are parameters. The touchdown velocity points straight down.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

From two sides and under two gravities the craft is on its pad at touchdown, sinking at the authored speed, and a touchdown before the start is refused.

- satisfied: true

# src/primitives/entity/aircraft/AutoMovieMotionSpacecraft.ts#AutoMovieMotionSpacecraft.slew

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

An entity on a `states` course between two attitudes at one place. The compiler finds how long the turn takes and its speeds.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The place, both attitudes, the start and the limits of rate, acceleration and jerk are parameters.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

Two turns about different axes go from one attitude to the other in place, never faster than their rate, the slower one longer, and a rate of nothing is refused.

- satisfied: true

# src/primitives/entity/aircraft/AutoMovieMotionSpacecraft.ts#AutoMovieMotionSpacecraft.dock

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

An entity on a `states` course in the target's orbital frame: the departure, the mouth of the corridor and the contact. The compiler finds the drift between them. The port and its axis are copied from the station; the `@todo` at `port` waits for states in a named frame.

- satisfied: false

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The target's rate, the departure, the port with its axis, the corridor, the closing speed and the three times are parameters.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

Two craft pass the mouth of their corridor and reach the port along its axis at the closing speed, in the attitude they are given, and a corridor that ends after the contact is refused.

- satisfied: true
