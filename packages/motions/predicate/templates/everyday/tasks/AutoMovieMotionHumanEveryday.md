# src/templates/everyday/tasks/AutoMovieMotionHumanEveryday.ts#AutoMovieMotionHumanEveryday.stand

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `Base.stand` for the whole length. The head, the hands, the arms and the turn of the trunk are yielded to whatever is layered over it.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The seconds, the support and the sway are parameters. An omitted sway stays with the operation, and an omitted settling adds no phase.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

Most feature cases stand their performer with it, and none asks for it alone. A case has to ask for both feet planted and the body over them for the whole hold.

# src/templates/everyday/tasks/AutoMovieMotionHumanEveryday.ts#AutoMovieMotionHumanEveryday.sit

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One operation and its clock from `Base.prepareSeating`. The contact with the seat, the settling and a crossing of the legs share that clock.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Every parameter goes to the primitive. The template adds the name and the decisive instant.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The cases of a seated performer in `actingCase.ts` open with it, without asking for the seat itself. A case has to ask for the pelvis on the seat from `seatContact` and for both feet on the floor.

# src/templates/everyday/tasks/AutoMovieMotionHumanEveryday.ts#AutoMovieMotionHumanEveryday.kneel

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One operation and its clock from `Base.prepareKneelTransition`.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The knee, the kind, the lengths, the posture and the way back up all go to the primitive.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The cases `kneel-one`, `kneel-both` and `kneel-sitBack` ask for the step before the knee and the knee before the settling, for the right shank on the floor and under the hip at `kneeContact`, and for a knee bent 140 to 157 degrees when sitting back on the heels.

# src/templates/everyday/tasks/AutoMovieMotionHumanEveryday.ts#AutoMovieMotionHumanEveryday.seatedHold

## @evidence .agents/skills/contracts/templates.md#primitive-composition

A turn of the trunk, a look and a tilt of the head share one rise and one return over a seat and two feet that are required to stay.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The yaw, the tilt, the target and the three lengths are parameters, and each omitted part is absent. The look takes the head along, which is stated in the template.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

No feature case plays it. The test beside the file asks for one turn and return shared by the parts and for a refusal from a standing entry. A case has to ask for the yaw of the chest at `settled` and for a pelvis that stays.

# src/templates/everyday/tasks/AutoMovieMotionHumanEveryday.ts#AutoMovieMotionHumanEveryday.leanOn

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `Base.support` with both feet and the back or a forearm as contacts, and with keys of the body upright and leaning.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The effector, the target, the angle and the lengths are parameters. The body leans backward onto the back and forward onto a forearm, by the sign of the authored angle. Static balance and a standing end are stated in the template.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The cases `everyday-lean-back` and `everyday-lean-forearm` ask for the back or the forearm bearing from `contact` to `release` for the stated seconds and not before, for the neck over that side of the hips, for both feet where they stood and for the stand at the end.

- satisfied: true

# src/templates/everyday/tasks/AutoMovieMotionHumanEveryday.ts#AutoMovieMotionHumanEveryday.brace

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `Base.brace` with its anticipation.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The kind, what is anticipated and both lengths are parameters. The set stance is the operation's own.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `standing-brace-push` asks for `set` after the stated seconds, for the feet apart along the push and across it, for lower hips, for the mass between the feet and for both palms before the breast until the end.

- satisfied: true

# src/templates/everyday/tasks/AutoMovieMotionHumanEveryday.ts#AutoMovieMotionHumanEveryday.pointAt

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `reachPoint` over the entered base, from the entry to the aimed finger and back.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The side, the target and both lengths are parameters. The reach finds the arm.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `reach-point-at` asks for `point` before `relax`, for a fingertip that has left its place at `point` and is back at the end. `reach-point-behind-the-shoulder` asks for a refusal that names the target. That the finger's line meets the target is not asked.

# src/templates/everyday/tasks/AutoMovieMotionHumanEveryday.ts#AutoMovieMotionHumanEveryday.gesture

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The clock and the operations of `Gesture.prepareStroke` over the entered base or a carrier.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Every parameter goes to the primitive. The template adds the name, the family and the decisive instant.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The twenty `gesture-*` cases ask for the four phases in order. Those that touch the face ask for the index tip on its place, `gesture-palmsTogether` for both palms flat on each other, and the nod and the shake for a head within 20 degrees. The rest ask for the order alone.

# src/templates/everyday/tasks/AutoMovieMotionHumanEveryday.ts#AutoMovieMotionHumanEveryday.swipeTouchscreen

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `traceSwipe` over the entered base, which owns the way to the glass, the stroke and the way back.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The screen, both ends as fractions of it, the hand and the three lengths are parameters.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The cases `everyday-swipe-right` and `everyday-swipe-left` ask for the pad of the index on the start of the stroke at `touchIn` and on its end at `touchOut`, on the glass between them for the stated seconds, and for the hand back where it was at `withdrawn`.

- satisfied: true

# src/templates/everyday/tasks/AutoMovieMotionHumanEveryday.ts#AutoMovieMotionHumanEveryday.typeText

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `Hand.type`, whose measured passage is also the length of the action.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The text, the keyboard and the pace go to the primitive. The compiler times the keys.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The cases `everyday-type-standing` and `everyday-type-seated` ask for every key of a line in the order of the text, each struck by the finger that owns it and 2 to 4 mm below its cap. No case asks for the pause after a key.

- satisfied: false

# src/templates/everyday/tasks/AutoMovieMotionHumanEveryday.ts#AutoMovieMotionHumanEveryday.headTilt

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `lookTilt` over the entered base.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The degrees, the duration and the manner are parameters. The way there, the hold and the way back each take a third of the duration, a ratio stated in the template and in its description.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The cases `everyday-head-tilt-left` and `everyday-head-tilt-right` ask for the order of the instants and a standing end. The angle of the head is not asked.

# src/templates/everyday/tasks/AutoMovieMotionHumanEveryday.ts#AutoMovieMotionHumanEveryday.look

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `lookAt` over the entered base. A cue puts the performer's reaction time before it.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The target, the parts that turn, the cue and the three lengths are parameters. Without a cue or an authored field the look starts from the exported `BINOCULAR_FIELD` of 60 degrees, whose source is cited there.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The cases `gaze-look-eyes-20` and `gaze-look-head-80` ask for eyes on the target at `settled` after `gazeOn` and for a standing end. The two `gaze-look-cued-*` cases ask for a wait before the eyes move, and `gaze-look-refuses-unseen-target` for a refusal that names the target.

# src/templates/everyday/tasks/AutoMovieMotionHumanEveryday.ts#AutoMovieMotionHumanEveryday.overShoulderGlance

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The part of `look` with the trunk among the segments that turn.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The target, the cue and the lengths are parameters. That the trunk turns is stated in the template, and no field is assumed.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

No feature case plays this name. The test beside the file asks for the trunk among the recruited segments. The case `gaze-look-cued-seen` measures the same operation at 120 degrees.

# src/templates/everyday/tasks/AutoMovieMotionHumanEveryday.ts#AutoMovieMotionHumanEveryday.shiftStandingWeight

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `trunkLean` that carries the body sideways over a `Base.stand`.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The metres and the lengths are parameters. The direction is to the left, so a negative distance goes to the right. Without a return the body stays on the shifted side.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The four `everyday-shift-weight-*` cases ask for hips that move by the stated distance over the floor, for both feet planted and for a standing end. The capture case `everyday-stance` asks for the distance within 5 mm.

# src/templates/everyday/tasks/AutoMovieMotionHumanEveryday.ts#AutoMovieMotionHumanEveryday.crouch

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `trunkCrouch` over a `Base.stand`, and one bearing contact of each palm on its thigh while the body is lowest.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The depth, the pitch and the three lengths are parameters. The palms bear halfway along the thighs, on the front, which is stated in the template.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `crouch-full` asks for both knees between 140 and 157 degrees at `lowest`, and `crouch-partial` for knees below that band. Both ask for the order of the instants. The palms on the thighs are not asked.

# src/templates/everyday/tasks/AutoMovieMotionHumanEveryday.ts#AutoMovieMotionHumanEveryday.patSurface

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One repeated stroke of the palm between a frame above the surface and the contact, over the entered base. The stroke gives the action its length.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The hand, both frames, the count, the seconds of one pat and the hold are parameters.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

No feature case plays it. The test beside the file asks for the declared hand, count, cycle and hold. A case has to count the contacts of the palm with the surface.
