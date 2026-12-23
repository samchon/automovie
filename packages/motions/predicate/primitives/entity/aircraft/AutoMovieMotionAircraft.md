# src/primitives/entity/aircraft/AutoMovieMotionAircraft.ts#AutoMovieMotionAircraft.flight

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

An entity on a `flight` course with an optional propeller rate. The outcome is the authored legs flown within their limits; the compiler finds the bank, the path between legs and the propeller's angle.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The model, the start, the legs, the limits and the propeller's rates are parameters. The propeller turns about the body's forward axis.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

One course rolls, rotates and lifts off at its own speeds, pitch and climb. Another, begun in the air on another heading, climbs or sinks on its own angle, and a negative acceleration is refused.

- satisfied: true

# src/primitives/entity/aircraft/AutoMovieMotionAircraft.ts#AutoMovieMotionAircraft.along

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

An entity on a timed `trajectory` course with an optional propeller rate. The compiler finds the attitude from the path.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The model, the trajectory and the propeller's rates are parameters.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The aircraft follows its turn with the propeller at its own speed and banks into the turn by the angle its speed and radius balance, and a turn that needs more bank than allowed is refused.

- satisfied: true
