# src/primitives/entity/aircraft/AutoMovieMotionRotorcraft.ts#AutoMovieMotionRotorcraft.flight

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

An entity on a `states` course through the waypoints, with four rotors that carry it. The compiler finds the path, the tilt and the speed of each rotor.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The waypoints, the greatest tilt, the craft's mass and limits and the rotors are parameters.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The test beside the file carries a quadrotor through its waypoints and asks that every rotor turns.

# src/primitives/entity/aircraft/AutoMovieMotionRotorcraft.ts#AutoMovieMotionRotorcraft.autorotate

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

An entity on a `states` course through the entry, the flare, the cushion and the touchdown, with one rotor on a `rate`. The compiler joins the states and turns the rotor.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Each key with its time, place, velocity, pitch and rotor speed, the heading and the spin are parameters. The rotor's speeds are the author's; no energy balance is checked.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The test beside the file lands the stock helicopter on its skids and asks that its main rotor turns.
