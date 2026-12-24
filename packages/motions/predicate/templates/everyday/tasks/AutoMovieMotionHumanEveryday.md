# src/templates/everyday/tasks/AutoMovieMotionHumanEveryday.ts#AutoMovieMotionHumanEveryday.stand

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `Base.stand` for the whole length. The head, the hands, the arms and the turn of the trunk are yielded to whatever is layered over it.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The seconds, the support and the sway are parameters. An omitted sway stays with the operation, and an omitted settling adds no phase.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `everyday-stand` asks for both feet planted where they are, for the mass within a foot's length of each sole over the floor, for the stated seconds and for a standing end.

Broken: neither the stated sway nor a stand on a prop is played. Repair: a case that asks for the path of the mass, and one on a platform.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/everyday/tasks/AutoMovieMotionHumanEveryday.ts#AutoMovieMotionHumanEveryday.sit

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One operation and its clock from `Base.prepareSeating`. The contact with the seat, the settling and a crossing of the legs share that clock.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Every parameter goes to the primitive. The template adds the name and the decisive instant.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `everyday-sit` asks for the chair that bears from `seatContact` to the end and not before, for hips that go down by at least 0.7 of a thigh, for both soles where they stood and for a seated end.

Broken: a crossing of the legs is not played by this case. Repair: a case with `cross` that asks for the ankle on the other knee from `crossed`.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/everyday/tasks/AutoMovieMotionHumanEveryday.ts#AutoMovieMotionHumanEveryday.kneel

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One operation and its clock from `Base.prepareKneelTransition`.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The knee, the kind, the lengths, the posture and the way back up all go to the primitive.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The cases `kneel-one`, `kneel-both` and `kneel-sitBack` ask for the step before the knee and the knee before the settling, for the right shank on the floor and under the hip at `kneeContact`, and for a knee bent 140 to 157 degrees when sitting back on the heels.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/everyday/tasks/AutoMovieMotionHumanEveryday.ts#AutoMovieMotionHumanEveryday.seatedHold

## @evidence .agents/skills/contracts/templates.md#primitive-composition

A turn of the trunk, a look and a tilt of the head share one rise and one return over a seat and two feet that are required to stay.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The yaw, the tilt, the target and the three lengths are parameters, and each omitted part is absent. The look takes the head along, as the parameter says.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `everyday-seated-hold` asks for shoulders turned by the stated yaw within 5 degrees at `settled` and square again at the end, for both eyes on the target, for a head that tilts to the stated side, for the seconds of the hold, and for the seat and both soles that stay.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/everyday/tasks/AutoMovieMotionHumanEveryday.ts#AutoMovieMotionHumanEveryday.leanOn

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `Base.support` with both feet and the back or a forearm as contacts, and with keys of the body upright and leaning.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The effector, the target, the angle and the lengths are parameters. The body leans backward onto the back and forward onto a forearm, by the sign of the authored angle. Static balance and a standing end are stated in the template.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The cases `everyday-lean-back` and `everyday-lean-forearm` ask for the back or the forearm bearing from `contact` to `release` for the stated seconds and not before, for the neck over that side of the hips, for both feet where they stood and for the stand at the end.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/everyday/tasks/AutoMovieMotionHumanEveryday.ts#AutoMovieMotionHumanEveryday.brace

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `Base.brace` with its anticipation.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The kind, what is anticipated and both lengths are parameters. The set stance is the operation's own.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `standing-brace-push` asks for `set` after the stated seconds, for the feet apart along the push and across it, for lower hips, for the mass between the feet and for both palms before the breast until the end.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/everyday/tasks/AutoMovieMotionHumanEveryday.ts#AutoMovieMotionHumanEveryday.pointAt

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `reachPoint` over the entered base, from the entry to the aimed finger and back.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The side, the target and both lengths are parameters. The reach finds the arm.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `reach-point-at` asks for `point` before `relax`, for an arm that goes from its shoulder toward the mark within 18 degrees at `point`, and for a fingertip that has left its place and is back at the end. `reach-point-behind-the-shoulder` asks for a refusal that names the target.

Broken: that the line of the finger itself meets the mark is not asked. Repair: a promise on the direction from one joint of a finger to its tip.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/everyday/tasks/AutoMovieMotionHumanEveryday.ts#AutoMovieMotionHumanEveryday.gesture

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The clock and the operations of `Gesture.prepareStroke` over the entered base or a carrier.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Every parameter goes to the primitive. The template adds the name, the family and the decisive instant.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The twenty `gesture-*` cases ask for the four phases in order. Those that touch the face ask for the index tip on its place, `gesture-palmsTogether` for both palms flat on each other, and the nod and the shake for a head within 20 degrees.

Broken: the rest ask for the order alone. Repair: each asks for the place and the facing of the hand that its name says.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/everyday/tasks/AutoMovieMotionHumanEveryday.ts#AutoMovieMotionHumanEveryday.swipeTouchscreen

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `traceSwipe` over the entered base, which owns the way to the glass, the stroke and the way back.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The screen, both ends as fractions of it, the hand and the three lengths are parameters.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The cases `everyday-swipe-right` and `everyday-swipe-left` ask for the pad of the index on the start of the stroke at `touchIn` and on its end at `touchOut`, on the glass between them for the stated seconds, and for the hand back where it was at `withdrawn`.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/everyday/tasks/AutoMovieMotionHumanEveryday.ts#AutoMovieMotionHumanEveryday.typeText

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `Hand.type`, whose passage is also the length of the action.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The text, the keyboard and a pause go to the primitive. The compiler times the keys.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The cases `everyday-type-standing` and `everyday-type-seated` ask for every key of a line in the order of the text, each struck by the finger that owns it and 2 to 4 mm below its cap. `everyday-type-pause` asks for the stated seconds between two presses.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/everyday/tasks/AutoMovieMotionHumanEveryday.ts#AutoMovieMotionHumanEveryday.headTilt

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `lookTilt` over the entered base.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The degrees, the seconds and the manner are parameters. One duration is split into thirds, as the parameter says, and an author who wants another rhythm gives the seconds of each part.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The cases `everyday-head-tilt-left`, `everyday-head-tilt-right` and `everyday-head-tilt-long-look` ask for the seconds of each part, for a head that leans to the stated side by the stated degrees from the hold to the return, for an upright one at the end and for a standing end.

Broken: the scatter of `manner` is not asked. Repair: a case that plays the same tilt with two seeds and asks for two lengths of the hold.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/everyday/tasks/AutoMovieMotionHumanEveryday.ts#AutoMovieMotionHumanEveryday.look

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `lookAt` over the entered base. A cue puts the performer's reaction time before it.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The target, the parts that turn, the cue, the field and the three lengths are parameters. Without a cue or an authored field the look starts from the exported `BINOCULAR_FIELD` of 60 degrees, whose source is cited there. The description says so and says what a wider field means.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The cases `gaze-look-eyes-20` and `gaze-look-head-80` ask for eyes on the target at `settled` after `gazeOn` and for a standing end. The two `gaze-look-cued-*` cases ask for a wait before the eyes move, and `gaze-look-refuses-unseen-target` for a refusal that names the target. `gaze-look-known-place` gives a field of its own to the same target and asks for eyes on it and for a trunk that has turned.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/everyday/tasks/AutoMovieMotionHumanEveryday.ts#AutoMovieMotionHumanEveryday.overShoulderGlance

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The part of `look` with the trunk among the segments that turn.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The target, the cue and the lengths are parameters. That the trunk turns is stated in the template, and no field is assumed.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `gaze-look-over-shoulder` asks for eyes on a target 120 degrees to the left at `settled`, for the right shoulder ahead of the left one and for a standing end.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/everyday/tasks/AutoMovieMotionHumanEveryday.ts#AutoMovieMotionHumanEveryday.shiftStandingWeight

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `trunkLean` that carries the body sideways over a `Base.stand`.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The metres and the lengths are parameters. The direction is to the left, so a negative distance goes to the right. Without a return the body stays on the shifted side.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The four `everyday-shift-weight-*` cases ask for hips that move by the stated distance over the floor, for a mass that goes at least 0.6 of it to the stated side, for both feet planted and for a standing end.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/everyday/tasks/AutoMovieMotionHumanEveryday.ts#AutoMovieMotionHumanEveryday.crouch

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `trunkCrouch` over a `Base.stand`, and one bearing contact of each palm on its thigh while the body is lowest.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The depth, the pitch and the three lengths are parameters. The palms bear halfway along the thighs, on the front, which is stated in the template.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `crouch-full` asks for both knees between 140 and 157 degrees at `lowest`, and `crouch-partial` for knees below that band. Both ask for the order of the instants and for each palm that bears on its own thigh from `lowest` to `ascend`.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/everyday/tasks/AutoMovieMotionHumanEveryday.ts#AutoMovieMotionHumanEveryday.patSurface

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One repeated stroke of the palm between a frame above the surface and the contact, over the entered base. The stroke gives the action its length.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The hand, both frames, the count, the seconds of one pat and the hold are parameters.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The cases `everyday-pat-right` and `everyday-pat-left` ask for the palm down on its place as often as stated, for a palm that never goes through it, for the seconds of the pats and for both soles that stay.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false
