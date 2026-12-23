# src/primitives/entity/vehicle/AutoMovieMotionVehicle.ts#AutoMovieMotionVehicle.drift

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

A slide with rolling rear wheels is added to a driven course. The yaw of the body and the countersteer at the wheels are the compiler's.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The slide keeps the author's angle and window; only the handbrake is stated as off.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

At the middle of the slide the test wants 15 degrees of yaw and 15 of opposite lock, with the steering wheel turned by its ratio, and a straight car at the end.

# src/primitives/entity/vehicle/AutoMovieMotionVehicle.ts#AutoMovieMotionVehicle.drive

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

A model with wheels, crank or oars is set on a trajectory. Wheel spin, steering and the cycles it publishes follow from the way it covers, in the compiler.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It separates the guide from the extra joint tracks.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The other vehicle tests drive through it, and one asks that a track on a rolling wheel is refused. The published cycles have no assertion under this name.

# src/primitives/entity/vehicle/AutoMovieMotionVehicle.ts#AutoMovieMotionVehicle.handbrakeTurn

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

The rear wheels are locked during the slide and the body turns through the author's angle. How the yaw grows and fades is computed by the vehicle's compiler.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It states the handbrake as on and nothing more.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

A turn of 20 degrees is measured at its middle, with rear wheels that stand still and front wheels that go on rolling.

# src/primitives/entity/vehicle/AutoMovieMotionVehicle.ts#AutoMovieMotionVehicle.imprint

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

The driving car, its wheels' sections and the soil are named. The place of each section and the ground's shape are the compiler's.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The displacement is handed on as it is.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

Each of two wheels leaves the ground flat before its section, presses it at the wheel's place, leaves the track to the end and presses nothing outside its section. The depth is not compared with the load and the soil, and one car is driven.

- satisfied: false

# src/primitives/entity/vehicle/AutoMovieMotionVehicle.ts#AutoMovieMotionVehicle.skid

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Locked rear wheels without a yaw make a straight skid. How the wheels stop and turn again is the compiler's.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The angle is set to zero, since that is what tells a skid from a turn.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The yaw is zero at the middle and at the end in the test shared with `drift`, while the rear wheel does not turn.

# src/primitives/entity/vehicle/AutoMovieMotionVehicle.ts#AutoMovieMotionVehicle.tow

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

The leader's coupling site and the trailer's own axles are named. The trailer's heading is integrated from the rule that its wheels do not slip sideways.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Leader and extra tracks are separated, without a starting pose.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

A cart is towed by a tram in a test that asks for its place behind the coupling. No animal draws a cart in it.
