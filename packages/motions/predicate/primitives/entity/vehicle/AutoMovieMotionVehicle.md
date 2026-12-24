# src/primitives/entity/vehicle/AutoMovieMotionVehicle.ts#AutoMovieMotionVehicle.drift

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

A slide with rolling rear wheels is added to a driven course. The yaw of the body and the countersteer at the wheels are the compiler's.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The slide keeps the author's angle and window; only the handbrake is stated as off.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

Slides to both sides at two speeds reach their own yaw with as much opposite lock, the rear wheels roll on, the car is straight at the end, and a slide past the end of the road is refused.

- satisfied: true

# src/primitives/entity/vehicle/AutoMovieMotionVehicle.ts#AutoMovieMotionVehicle.drive

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

A model with wheels, crank or oars is set on a trajectory. Wheel spin, steering and the cycles it publishes follow from the way it covers, in the compiler.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It separates the guide from the extra joint tracks.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

A chair's two wheels roll apart by its track and the swept heading, and a wheel the rig lacks and a second drive of a rolling wheel are refused by name. Cars, carts and boats of the other cases drive through it. A car's course with a `transition` is refused by the compiler, so the case of a car that eases from a straight into a bend stays red until its wheels follow such a course.

- satisfied: false

# src/primitives/entity/vehicle/AutoMovieMotionVehicle.ts#AutoMovieMotionVehicle.handbrakeTurn

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

The rear wheels are locked during the slide and the body turns through the author's angle. How the yaw grows and fades is computed by the vehicle's compiler.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It states the handbrake as on and nothing more.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

Turns to both sides at two speeds reach their own yaw with the rear wheels standing still and the front ones rolling, and a slide past the end of the road is refused.

- satisfied: true

# src/primitives/entity/vehicle/AutoMovieMotionVehicle.ts#AutoMovieMotionVehicle.imprint

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

The driving car, its wheels' sections and the soil are named. The place of each section and the ground's shape are the compiler's.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The displacement is handed on as it is.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

Each wheel leaves the ground flat before its section, presses it there, leaves the track to the end and presses nothing outside. A heavier load and a softer soil press deeper, and a wheel the car lacks is refused.

- satisfied: true

# src/primitives/entity/vehicle/AutoMovieMotionVehicle.ts#AutoMovieMotionVehicle.skid

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Locked rear wheels without a yaw make a straight skid. How the wheels stop and turn again is the compiler's.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The angle is set to zero, since that is what tells a skid from a turn.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

At two speeds the car keeps straight while its rear wheels stand still, and a slide past the end of the road is refused.

- satisfied: true

# src/primitives/entity/vehicle/AutoMovieMotionVehicle.ts#AutoMovieMotionVehicle.tow

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

The leader's coupling site and the trailer's own axles are named. The trailer's heading is integrated from the rule that its wheels do not slip sideways.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Leader and extra tracks are separated, without a starting pose.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The cart stays on the hitch of a tram on a straight way and of a car round a bend, where it turns after it, and a hitch that is not there is refused.

- satisfied: true
