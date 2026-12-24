# src/templates/carrier/AutoMovieMotionHumanTransit.ts#AutoMovieMotionHumanTransit.boardAndAlightTransit

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `Base.footwork` over the authored places of the feet, with `Look.at` for the eyes and `Grip.on` for a bar. A fare is a `Reach.arm` in a stop between two steps. A lift adds the pressed beats that the work templates share and one `Mechanism.drive` for each leaf of its door.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Every footfall, the lift of the feet, the bar and all seconds are given. The declaration derives neither the direction nor the height of a sill; the author states each place at the height of its floor. The door opens after an authored wait and reads no state of the lift.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The cases `transit-board-bus`, `transit-board-train` and `transit-ride-lift` ask for the feet at their places, the palm on the reader, the fingers on the buttons and the feet on either side of the gap. The tests beside the file read the declaration only. Alighting, a stair and a vehicle that moves have no case, and the hand holds the bar at one place. Unproven: the cases are written, not run. Repair: play a way out and a stair, and run them when the engine is finished.

- satisfied: false

# src/templates/carrier/AutoMovieMotionHumanTransit.ts#AutoMovieMotionHumanTransit.standRideWithStrapOrPole

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `Base.footwork` on the vehicle with its sinks, a `Grip.on` for the strap or pole and a trunk lean for each answer to the ride.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The leans, the bend of the knees and their seconds are authored, those of `RIDES` too, and no source gives their size. The one sum turns the way of the vehicle into the passenger's own frame. Broken: the size and the instants of a lean follow from how the vehicle speeds up, brakes and turns, and the author has to time them by hand, because no base keeps its balance on a support that moves. Repair: state only how firmly the passenger stands when the engine has such a base, as the tag at `RIDES` says.

- satisfied: false

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `transit-stand-in-bus` asks for the grip and both feet on a bus that brakes, and for the trunk to go back. The small step is read by a test beside the file only, and the swing of the strap itself is not driven. Unproven: the case is written, not run. Repair: play an answer with a step, and run them when the engine is finished.

- satisfied: false

# src/templates/carrier/AutoMovieMotionHumanTransit.ts#AutoMovieMotionHumanTransit.rollAndLiftSuitcase

## @evidence .agents/skills/contracts/templates.md#primitive-composition

A roll is a `Base.travel` with a `Custody.push` in the walker's frame, and a `Mechanism.drive` where the bar is drawn first. Stowing the bar, and shutting a lid, is the driven beat that the work templates share. A hoist is a `Base.footwork` with sinks, a `Custody.share` of both hands and a trunk lean.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The pose in which the suitcase rolls, its lifts and the poses of the hoist are given by the author, and so are the depth of the squat in thigh lengths and the lean. The sums add the authored seconds and heights of the bumps. The effort of the hoist does not follow the mass, and the words of the parameters promise none. Broken: the tilt that keeps the wheels on the floor follows from the hand, the bar and the suitcase, and the author has to state it. Repair: state the contact of the wheels and leave the tilt to the engine when a pushed load may touch the floor in its own frame.

- satisfied: false

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The cases `transit-trail-suitcase`, `transit-roll-spinner`, `transit-stow-suitcase-bar` and `transit-hoist-suitcase` ask for the grips, the travel of the bar and the way of the case. The lid is read by a test beside the file only, and a car boot has no case. The suitcase model has no release button, so no thumb presses one. Unproven: the cases are written, not run. Repair: play the lid, and run them when the engine is finished.

- satisfied: false
