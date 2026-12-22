# src/templates/interaction/social/AutoMovieMotionHumanCollaboration.ts#AutoMovieMotionHumanCollaboration.escortByElbowAndGuide

## @evidence .agents/skills/contracts/templates.md#primitive-composition

A walk of the guest and a guide linked to it, with a grip on the elbow and a palm on the back.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The route, the side, the place on the back and the lengths are parameters.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `collaboration-escort` asks only for the order of the instants. A case has to ask for the hand on the elbow along the way.

# src/templates/interaction/social/AutoMovieMotionHumanCollaboration.ts#AutoMovieMotionHumanCollaboration.twoPersonFurnitureMove

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `Custody.share` of the piece between four hands, a `Base.travel` of each person, a crouch at both ends and an optional look back.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The holds, the routes, every pose of the piece, the doorway, the squat and the lengths are parameters. `FURNITURE_SQUAT` holds authored values.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

No feature case plays it. A case has to ask for four grips from the lift to the set-down and for a piece that passes the doorway without touching it.

# src/templates/interaction/social/AutoMovieMotionHumanCollaboration.ts#AutoMovieMotionHumanCollaboration.bucketBrigadePass

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The `Handling.pickUp` of the first person, an `Exchange` between each pair of neighbours, given a lean and a turn of the hips for each body, and the `Handling.putDown` of the last.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The line, the items with their handles and marks, the joint, the reach and the set-down are parameters. `BUCKET_LINE` holds authored values. The lengths of the reaches are left to the compiler.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `collaboration-bucket-brigade` asks for the first offer before its end. A case has to ask for a pail that goes through all hands and stands on its mark.

# src/templates/interaction/social/AutoMovieMotionHumanCollaboration.ts#AutoMovieMotionHumanCollaboration.tugOfWarAndPullRescue

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One of three acts by its mode: grips on particles of a rope with authored steps, a lunge that grips the partner and pulls with a palm to catch, or a grip on a climber who changes support from the edge to the feet.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Every place of a hand, a sole and a knee, every heave, the stance and the lengths are parameters. `PULLING_STANCES` holds authored values.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `collaboration-pull-rescue` plays the rope and asks only for the order of the instants. A case has to ask for hands that stay on their particles, and the other two modes are not played.

# src/templates/interaction/social/AutoMovieMotionHumanCollaboration.ts#AutoMovieMotionHumanCollaboration.blockAndShieldPartner

## @evidence .agents/skills/contracts/templates.md#primitive-composition

A `Base.travel` of each, the protector's crouch, lean and palms on the partner, the partner's clutching palm and optional lean, and a look of both at the threat.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Both routes, the threat, the arms, the clutch, the peek, the guard and the lengths are parameters. `BLOCK_INTENSITIES` holds authored values.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `collaboration-shield` asks only for the order of the instants. A case has to ask for a protector between the threat and the partner.
