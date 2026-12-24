# src/primitives/entity/aircraft/AutoMovieMotionRotorcraft.ts#AutoMovieMotionRotorcraft.flight

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

An entity on a `states` course through the waypoints, with four rotors that carry it. The compiler finds the speed of each rotor. It plays a course straight up or down only: the `@todo` at `flight` waits for a rotor course that leans the craft.

- satisfied: false

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The waypoints, the greatest tilt, the craft's mass and inertia and the rotors are the author's, and nothing is derived from them.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

A quadrotor passes three waypoints of a climb and turns each rotor its own way. The case of a waypoint at its side, with the lean toward it, back to stop and within the tilt, is red until the engine leans the craft. One craft is played.

- satisfied: false

# src/primitives/entity/aircraft/AutoMovieMotionRotorcraft.ts#AutoMovieMotionRotorcraft.autorotate

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

An entity on a `states` course through the entry, the flare, the cushion and the touchdown, with one rotor on a `rate`. The compiler joins the states and turns the rotor.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Each key with its time, place, velocity, pitch and rotor speed, the heading and the spin are parameters. The rotor's speeds are the author's; no energy balance is checked.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

Two descents on different headings pass their keys and end on the ground without climbing, the rotor turns the way it is told and stays on its mast, and a descent that climbs is refused.

- satisfied: true
