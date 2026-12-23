# src/templates/interaction/social/AutoMovieMotionHumanCollaboration.ts#AutoMovieMotionHumanCollaboration.escortByElbowAndGuide

## @evidence .agents/skills/contracts/templates.md#primitive-composition

A walk of the guest and a guide linked to it, with a grip on the elbow and a palm on the back.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The route, the side, the place on the back and the lengths are parameters.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The cases `collaboration-escort` and `-left` ask for the hand on the guest and the palm on the back all along the way, for the guide on the stated side, for the guest at the mark and for a guide who walks as far.

Unproven: they are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/interaction/social/AutoMovieMotionHumanCollaboration.ts#AutoMovieMotionHumanCollaboration.twoPersonFurnitureMove

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `Custody.share` of the piece between four hands, a `Base.travel` of each person, a crouch at both ends and an optional look back.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The holds, the routes, every pose of the piece, the doorway, the squat and the lengths are parameters. The squat is a bend of the knees in degrees, so it is as deep for one body as for another. `FURNITURE_SQUAT` holds authored values.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `collaboration-furniture-move` plays two people with a dining table through a doorway. It asks for four grips from the lift to the set-down, for squats at both, for the table at its lifted and at its last place, for two long edges between the jambs, one higher than the other, and for both people at their marks.

Unproven: it is written, not run. Repair: run it when the engine is finished.

- satisfied: false

# src/templates/interaction/social/AutoMovieMotionHumanCollaboration.ts#AutoMovieMotionHumanCollaboration.bucketBrigadePass

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The `Handling.pickUp` of the first person, an `Exchange` between each pair of neighbours, given a lean and a turn of the trunk toward the other one for each body, and the `Handling.putDown` of the last.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The line, the items with their handles and marks, the joint, the reach and the set-down are parameters. The way of each turn and lean is read from where the neighbour stands. `BUCKET_LINE` holds authored values. The lengths of the reaches are left to the compiler.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `collaboration-bucket-brigade` plays three people. It asks for a pail that each of them has in turn, for shoulders turned toward the neighbour at every hand-over and for a pail that ends on its mark at the height it came from.

Unproven: it is written, not run. Repair: run it when the engine is finished.

- satisfied: false

# src/templates/interaction/social/AutoMovieMotionHumanCollaboration.ts#AutoMovieMotionHumanCollaboration.tugOfWarAndPullRescue

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One of three acts by its mode: grips on particles of a rope with authored steps, a lunge that grips the partner and pulls with a palm to catch, or a grip on a climber who changes support from the edge to the feet.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Every place of a hand, a sole and a knee, every heave, the stance and the lengths are parameters.

Broken: the angle of the lean and the bend of the knees in `pulling` and `pullBack` stand for a load that nobody states, and the way of the pulled side is authored beside them. A child and a giant on one rope lean alike. Repair: state the force of the pull once the compiler takes the load of a grip on a cord or on another body, as the `@todo` at `pulling` says.

- satisfied: false

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `collaboration-pull-rescue` asks both pullers of the rope for hands that stay on it, for bent knees and a lean away from the other at each heave, and for the winner's hands and the loser's feet to go the way of both heaves. `collaboration-pull-back` asks for the lunge, for the hand on the arm, for a partner who comes back to the stated place and for the palm that catches. `collaboration-haul-up` asks for the two hands on each other's wrists, for the free hand on the edge and for a climber who ends standing on the landing.

Unproven: they are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/interaction/social/AutoMovieMotionHumanCollaboration.ts#AutoMovieMotionHumanCollaboration.blockAndShieldPartner

## @evidence .agents/skills/contracts/templates.md#primitive-composition

A `Base.travel` of each, the protector's crouch, lean and palms on the partner, the partner's clutching palm and optional lean, and a look of both at the threat.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Both routes, the threat, the arms, the clutch, the peek, the guard and the lengths are parameters. The guard is a bend of the knees and a lean in degrees. `BLOCK_INTENSITIES` holds authored values.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The cases `collaboration-shield` and `-calm` ask for a protector who faces the threat before the partner, for the eyes of both on it, for bent knees, for both palms on the partner's hips and the partner's palm on the shoulder, and in the calm one for a partner who leans out to see.

Unproven: they are written, not run. Repair: run them when the engine is finished.

- satisfied: false
