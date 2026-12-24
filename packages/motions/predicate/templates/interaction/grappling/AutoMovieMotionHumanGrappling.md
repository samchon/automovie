# src/templates/interaction/grappling/AutoMovieMotionHumanGrappling.ts#AutoMovieMotionHumanGrappling.grapple

## @evidence .agents/skills/contracts/templates.md#primitive-composition

A turn, a crouch or both of the trunk and an optional palm contact, over the entered base.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The blocking with its degrees or metres, the contact and the lengths are parameters. A denied cue has neither movement nor contact, which its name says.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`grappling-stage-seoi-nage` asks for a quarter turn of the thrower's shoulders and for the partner's hips down by the stated depth on one accent, and `clinch-stage-back`, `-side` and `-denied` for the depth, the turn and the stillness of other cues. The test beside the file asks for no contact in a denied cue.

`clinch-stage-turned-under` asks for the turn and the depth of one role together. `grappling-stage-cue-contact` asks for the palm on the partner's shoulder from the accent to the release.

Unproven: they are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/interaction/grappling/AutoMovieMotionHumanGrappling.ts#AutoMovieMotionHumanGrappling.clinch

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `meetingLink` with the two holds and an optional crouch under the partner.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The partner, both holds, the crouch and the lengths are parameters.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`grappling-clinch-plum` and `-held-longer` ask for both palms on the partner's nape from `ready` to `relax` and for the stated hold, `-pulled-back` for the same while the partner leans away, and `-from-below` while the hips are down by the stated depth. `clinch-collar-and-sleeve` asks for two grips on a coat.

Unproven: they are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/interaction/grappling/AutoMovieMotionHumanGrappling.ts#AutoMovieMotionHumanGrappling.headlock

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The play of `clinch` with a forearm on the neck and the other palm on the head.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The side, both sites and the lengths are parameters.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`grappling-headlock-from-behind` and `-left` ask for the forearm on the throat and the other palm on the back of the head from `ready` to `relax`, while the partner gives ahead, and for the stated hold.

Unproven: they are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/interaction/grappling/AutoMovieMotionHumanGrappling.ts#AutoMovieMotionHumanGrappling.restrain

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The play of `clinch` under its own name.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The parameters of `clinch` pass through.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`grappling-restrain` asks for a palm on each shoulder of a partner who leans away, from `ready` to `relax`, and for the stated seconds.

Unproven: it is written, not run. Repair: run it when the engine is finished.

- satisfied: false

# src/templates/interaction/grappling/AutoMovieMotionHumanGrappling.ts#AutoMovieMotionHumanGrappling.grab

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `gripOn` at a site of the partner's body or garment, with its release and return.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The side, the site and the lengths are parameters. The hand may turn about the site's normal, which is stated in the template.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`grappling-grab` asks for the palm on the partner's shoulder from `ready` to `relax` and for the stated hold, and `clinch-mutual-choke` for two grabs at one second.

Unproven: they are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/interaction/grappling/AutoMovieMotionHumanGrappling.ts#AutoMovieMotionHumanGrappling.hairPull

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `reachArm` that keeps the palm on the hair as it moves and then plays the staged pull, if there is one, and one `handClose` that closes the digits there. The `@todo` names what the compiler lacks: the load of a grip on another body.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The side, the site, the pull and the lengths are parameters. The digits open from the start of the reach and close by the contact.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`grappling-hairPull` and `-from-behind-left` ask for the palm on the held place from `ready` to `relax` while the partner's head is drawn by the stated metres, and for bent fingers. The test beside the file asks for the contact that follows and for the closing hand.

`grappling-hairPull-torn` asks for a hand that goes on by itself to the stated place over the crown.

Unproven: they are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/interaction/grappling/AutoMovieMotionHumanGrappling.ts#AutoMovieMotionHumanGrappling.hairPulled

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `trunkHead` that takes the held place of the head where it is drawn, keeps it there and lets it come back.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The place of the head, where it goes and the lengths are parameters. The rest of the hold after the draw is `hold` less `draw`.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`grappling-hairPull` asks for the crown ahead and down by the stated metres at `drawn`, and `-from-behind-left` for the back of the head back and down, with the hand on it. The test beside the file asks for the four phases.

Unproven: they are written, not run. Repair: run them when the engine is finished.

- satisfied: false
