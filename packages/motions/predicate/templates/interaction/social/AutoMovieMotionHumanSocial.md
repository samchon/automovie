# src/templates/interaction/social/AutoMovieMotionHumanSocial.ts#AutoMovieMotionHumanSocial.whisper

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The play of `Touch.kiss` at the partner's ear, with an optional hand beside the mouth and an optional spoken line.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The ear, the gap, the shielding hand, the line and the lengths are parameters. The shield stands the performer's own hand breadth from the mouth, a share the template states.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `social-whisper` asks for the mouth at the partner's ear from `ready` to `relax`. The shielding hand is played in `social-act-whisper-listen`, which asks only for the order of the instants.

# src/templates/interaction/social/AutoMovieMotionHumanSocial.ts#AutoMovieMotionHumanSocial.whisperListen

## @evidence .agents/skills/contracts/templates.md#primitive-composition

A lean of the trunk to the whisperer and a tilt of the head.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The target, both angles, the side and the lengths are parameters.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `social-act-whisper-listen` plays it and asks nothing of it, since the asked order is the whisperer's. A case has to ask for a head nearer to the mouth.

# src/templates/interaction/social/AutoMovieMotionHumanSocial.ts#AutoMovieMotionHumanSocial.cheekKiss

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The play of `Touch.kiss`, or, with a style, a face with closed eyes, a `trunkHead` to the cheek and to the other one, a tilt and both palms on the partner.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The cheek, the style, the crossing and the lengths are parameters. `KISSES`, `KISS_FRAMINGS` and `KISS_CROSS_SECONDS` hold authored values, and the tilt goes to the left, as its description says.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `social-cheekKiss` asks for the mouth on the cheek through the hold. The cases `social-act-kiss-tender` and `-double` ask only for the order of the instants, so the closed eyes, the framing hands and the second cheek are not asked.

# src/templates/interaction/social/AutoMovieMotionHumanSocial.ts#AutoMovieMotionHumanSocial.foreheadKiss

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The parts of `cheekKiss` at the forehead.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The partner, the style and the lengths are parameters.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `social-foreheadKiss` asks for the mouth on the forehead through the hold. `social-act-kiss-forehead` asks only for the order of the instants.

# src/templates/interaction/social/AutoMovieMotionHumanSocial.ts#AutoMovieMotionHumanSocial.lipKiss

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The parts of `cheekKiss` at the mouth.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The partner, the style and the lengths are parameters.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `social-act-lip-kiss` asks only for the order of the instants. A case has to ask for joined mouths and noses that pass.

# src/templates/interaction/social/AutoMovieMotionHumanSocial.ts#AutoMovieMotionHumanSocial.receiveKiss

## @evidence .agents/skills/contracts/templates.md#primitive-composition

A face with closed eyes and an added pitch of the head.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The pitch, the lead of the eyes and the lengths are parameters. `KISSED_CHIN_DEGREES` is an authored value.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The cases `social-act-kiss-forehead` and `social-act-lip-kiss` play it and ask nothing of it. A case has to ask for shut lids before the touch.

# src/templates/interaction/social/AutoMovieMotionHumanSocial.ts#AutoMovieMotionHumanSocial.handKiss

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One reach of each role through a low and a high shared meeting, and for the kisser a `trunkHead` to the back of the hand, a bow and closed eyes.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The hands, the width, the bow, the style and the lengths are parameters, and `HAND_KISS` holds authored values. The heights of both meetings, waist and chest, are stated in the template.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `social-act-hand-kiss` asks only for the order of the instants. A case has to ask for the mouth on the back of the hand and for joined palms.

# src/templates/interaction/social/AutoMovieMotionHumanSocial.ts#AutoMovieMotionHumanSocial.shoulderPat

## @evidence .agents/skills/contracts/templates.md#primitive-composition

A palm that stays on its target and one repeated stroke from it, with an optional squeeze of the hand and an optional nod.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The count, the clearance, the squeeze, the nod and the lengths are parameters.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `social-shoulderPat` asks for the palm on the shoulder from `ready` to `relax`. `social-act-shoulder-pat` asks only for the order of the instants. The pats are not counted.

# src/templates/interaction/social/AutoMovieMotionHumanSocial.ts#AutoMovieMotionHumanSocial.backRub

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One trace of the palm along a path on the back and a lean to it.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The path, its seconds, the lean and the lengths are parameters. `BACK_RUBS` holds authored values.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `social-act-back-rub` asks only for the order of the instants. A case has to ask for a palm that stays on the back along its path.

# src/templates/interaction/social/AutoMovieMotionHumanSocial.ts#AutoMovieMotionHumanSocial.handSqueeze

## @evidence .agents/skills/contracts/templates.md#primitive-composition

A palm brought to the partner's hand, one `handSequence` that presses and eases, and a nod.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Both hands, the face of the partner's hand, the accent, the nod and the lengths are parameters. The held shape is `HAND_HOLDS.palmToPalm`, and `HAND_ACCENTS` holds authored presses.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `social-act-hand-squeeze` asks for the order of the presses. A case has to ask for the palm on the hand and for fingers that close further in each press.

# src/templates/interaction/social/AutoMovieMotionHumanSocial.ts#AutoMovieMotionHumanSocial.flickOff

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The play of `Touch.touch` with the pad of the index finger and one stroke to a second frame.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The side, both frames, the delay and the lengths are parameters. The stroke lasts for the hold.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `social-flickOff` asks for the fingertip within 7 centimetres of the shoulder through the hold. A case has to ask for the sweep to its far end.

# src/templates/interaction/social/AutoMovieMotionHumanSocial.ts#AutoMovieMotionHumanSocial.comfort

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The play of `Touch.touch` with one palm.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The side, the target, the delay and the lengths are parameters. The palm may turn about the normal of the target, which the template states.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `social-comfort` asks for the palm on the shoulder through the hold.

# src/templates/interaction/social/AutoMovieMotionHumanSocial.ts#AutoMovieMotionHumanSocial.firmPress

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The play of `Touch.touch` with one flat palm.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The parameters are those of `comfort`. No force is declared.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `social-firmPress` asks for the palm on the shoulder through the hold. A flat hand and a pressure are not asked.

# src/templates/interaction/social/AutoMovieMotionHumanSocial.ts#AutoMovieMotionHumanSocial.fistBump

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The play of `Touch.highFive` of the kind `fistBump`.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The cast, the role, the width and the lengths are parameters.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `social-fistBump` asks for joined fists at one shared second.

# src/templates/interaction/social/AutoMovieMotionHumanSocial.ts#AutoMovieMotionHumanSocial.lowFive

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The play of `Touch.highFive` of the kind `lowFive`.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The parameters are those of `fistBump`.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `social-lowFive` asks for joined palms at one shared second. The test beside the file asks for the height of the hips and for a refusal of a distant partner.

# src/templates/interaction/social/AutoMovieMotionHumanSocial.ts#AutoMovieMotionHumanSocial.pinkyPromise

## @evidence .agents/skills/contracts/templates.md#primitive-composition

A reach of the little finger, to the carrying place for the initiator and to the partner's finger for the responder, one `handSequence` of the hook, and the initiator's repeated bounce.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The role, the bounces with their metres, the hook, the press and the lengths are parameters. `PINKY_PROMISE` and `PINKY_HOOK` hold authored values.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `social-act-pinky` asks only for the order of the instants. A case has to ask for hooked fingers through the bounces and for joined thumbs.

# src/templates/interaction/social/AutoMovieMotionHumanSocial.ts#AutoMovieMotionHumanSocial.bump

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Both roles of `fistBump`.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The parameters of `fistBump` pass through.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `social-bump-window` asks for joined fists at one second and for a meeting inside the stated window.

# src/templates/interaction/social/AutoMovieMotionHumanSocial.ts#AutoMovieMotionHumanSocial.toast

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Both roles of `Touch.highFive` of the kind `toast`.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The cast with its glasses, the width and the lengths are parameters.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `social-toast-mimed` asks for joined fists at one shared second. Held glasses are asked by the test beside the file and are not played.

# src/templates/interaction/social/AutoMovieMotionHumanSocial.ts#AutoMovieMotionHumanSocial.toastOfFour

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The contacts of two `toast` pairs on one clock of four roles.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Both pairs with their widths and meetings, and the lengths, are parameters.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `social-toast-of-four-at` asks for four fists at one point at one second. The test beside the file asks for each pair's own rims.

# src/templates/interaction/social/AutoMovieMotionHumanSocial.ts#AutoMovieMotionHumanSocial.hug

## @evidence .agents/skills/contracts/templates.md#primitive-composition

A palm for each stated arm, resting, patting or rubbing, a `Meeting.link` for the forearms that lie on the partner, a `Base.nestle` of the chests, and the stated lean, sway, head and steps.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Every part of the style is a parameter, and an omitted part is absent, except the arms, which are both palms on the back, as their description says. `HUGS` holds authored values.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `social-hug` asks for both palms on the partner's upper and lower back through the hold. The five `social-act-hug-*` cases ask only for the order of the instants, so the chests, the forearms and the sway are not asked.

# src/templates/interaction/social/AutoMovieMotionHumanSocial.ts#AutoMovieMotionHumanSocial.shoulderClasp

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The parts of `hug` with one right palm of each partner.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The cast, the delay and the lengths are parameters. The hand and the shoulder are those the description names.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `social-shoulderClasp` asks for the first partner's palm on the second's left shoulder through the hold. The second partner's palm is not asked.

# src/templates/interaction/social/AutoMovieMotionHumanSocial.ts#AutoMovieMotionHumanSocial.rockPaperScissors

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Each player's round is one hand phrase, whose first beat repeats the fist and whose second one opens it, with the other palm under it where the author asks for that. Two gazes and one face lie beside it, on one clock that both agree on.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Hands, signs, the number of pumps, the places and the seconds are parameters, and `ROUNDS` has authored numbers for a round in the air and one on the palm. Which sign beats which is a table of the game, read to choose the face of the outcome.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The cases `social-rock-paper-scissors-open` and `social-rock-paper-scissors-onPalm` ask for the three pumps in order, for both signs at the same second, for bent and straight fingers of each sign, for the grin of the winner and the wince of the loser and, in the second one, for the fist on the palm. They have not been played. The test beside the file asks for the face of each of the three outcomes.

# src/templates/interaction/social/AutoMovieMotionHumanSocial.ts#AutoMovieMotionHumanSocial.armWrestle

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Both roles of `armWrestleRole`.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The parameters of `armWrestleRole` pass through.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

No feature case calls it by this name. The cases of `armWrestleRole` play both roles.

# src/templates/interaction/social/AutoMovieMotionHumanSocial.ts#AutoMovieMotionHumanSocial.armWrestleRole

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `reachArm` through the shared meeting, turned about the line between both elbows, with an elbow braced on the table and one `Meeting.clasp`.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The table, the pads, the sway with its reversals, the pin, the winner and the lengths are parameters. Each reversal states its second from `go`.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The cases `social-arm-wrestle-one-wins` and `-other-wins` ask for joined palms at `set` and for the stated seconds of each phase. The test beside the file asks for elbows on the table. Which hand goes down is not asked.

# src/templates/interaction/social/AutoMovieMotionHumanSocial.ts#AutoMovieMotionHumanSocial.thumbWrestle

## @evidence .agents/skills/contracts/templates.md#primitive-composition

A palm brought to the shared meeting, one `Meeting.clasp` and one repeated stroke of the joined hands. The thumbs are not declared.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The width, the amplitude, the count, its seconds and the lengths are parameters.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `social-thumb-wrestle` asks for joined palms from the clasp to the release and for at least two seconds of pumping.

# src/templates/interaction/social/AutoMovieMotionHumanSocial.ts#AutoMovieMotionHumanSocial.carry

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `Group.bearing` for each bearer and one `Group.borne`.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The cast, the hold's key and the lengths are parameters.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

No feature case calls it by this name. The carried styles of `rescueCarry` use it. A case has to ask for a borne body that leaves the floor on its bearers.

# src/templates/interaction/social/AutoMovieMotionHumanSocial.ts#AutoMovieMotionHumanSocial.helpUp

## @evidence .agents/skills/contracts/templates.md#primitive-composition

A grip of each on the other's palm, a crouch and a backward lean of the helper, and a `Base.standUp` from a seat or a `Base.getUp` from the floor of the helped person.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The hand, the seat or the floor with its postures, the counterweight and the lengths are parameters. `HELP_COUNTER` and `HELP_POSTURES` hold authored values.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

No feature case plays it. A case has to ask for a grip that lasts from the clasp to standing and for a helped person on the feet at the end.

# src/templates/interaction/social/AutoMovieMotionHumanSocial.ts#AutoMovieMotionHumanSocial.supportWalk

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The play of `supportedWalk` and two plays of `supportingWalk`.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The cast, the route, the sites and the lengths are parameters.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `social-support-walk` asks for a walk before its release, for hips at least half a metre further on, and, all the way between the two, for a forearm of the helped person on each helper and a hand of each helper around a wrist. It has not been played since it was corrected. The tests beside the file ask for six contacts and for a refusal of a shoulder out of reach.

# src/templates/interaction/social/AutoMovieMotionHumanSocial.ts#AutoMovieMotionHumanSocial.supportedWalk

## @evidence .agents/skills/contracts/templates.md#primitive-composition

A `Base.travel` and one `Meeting.link` for the forearm on each helper's shoulder.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The parameters are those of `supportWalk`. The first helper is on the left and the second on the right, which the template states.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The test beside the file asks for the forearms' contacts. The case `social-support-walk` plays it through `supportWalk`.

# src/templates/interaction/social/AutoMovieMotionHumanSocial.ts#AutoMovieMotionHumanSocial.supportingWalk

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `Meeting.link` that follows the helped person's action, with a grip on the wrist and a palm on the back.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The parameters are those of `supportWalk`.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The test beside the file asks for two helpers with different wrists on one walk. The case `social-support-walk` plays it through `supportWalk`.

# src/templates/interaction/social/AutoMovieMotionHumanSocial.ts#AutoMovieMotionHumanSocial.supportWalkAlone

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The parts of `supportWalk` with one helper.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The side, the route and the lengths are parameters. `WALK_SITES` names the places of each side.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `social-act-walk-alone` asks only for the order of the instants. A case has to ask for the forearm on the shoulder along the way.

# src/templates/interaction/social/AutoMovieMotionHumanSocial.ts#AutoMovieMotionHumanSocial.handHold

## @evidence .agents/skills/contracts/templates.md#primitive-composition

A reach of each to the shared meeting and one `handSequence` of the held fingers with their accent.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The fingers, the width, the accent and the lengths are parameters. The first gives the right hand and the second the left, as their description says.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `social-act-hand-hold` asks only for the order of the instants. A case has to ask for joined palms and for fingers that do not pass through each other.

# src/templates/interaction/social/AutoMovieMotionHumanSocial.ts#AutoMovieMotionHumanSocial.handHoldWalk

## @evidence .agents/skills/contracts/templates.md#primitive-composition

A walk of the leader and a follower linked to it, each with a grip on the other's palm and with held fingers.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The route, the side, the fingers and the lengths are parameters. `HAND_WALK_SWING` is an authored share for the route.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `social-act-hand-walk` asks only for the order of the instants. A case has to ask for joined hands along the way and for steps in time.

# src/templates/interaction/social/AutoMovieMotionHumanSocial.ts#AutoMovieMotionHumanSocial.armInArmWalk

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The linked walk of `handHoldWalk` with forearms that bear on each other and the host's palm on the own waist.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The route, the side and the lengths are parameters.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `social-act-arm-in-arm` asks only for the order of the instants. A case has to ask for the guest's hand on the host's forearm.

# src/templates/interaction/social/AutoMovieMotionHumanSocial.ts#AutoMovieMotionHumanSocial.headOnShoulder

## @evidence .agents/skills/contracts/templates.md#primitive-composition

A lean, a tilt and a cheek laid on the shoulder for the one who rests, and a lowered shoulder with an optional arm and an optional cheek for the one who supports.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The shoulder, the lean, the give, both options and the lengths are parameters. `HEAD_ON_SHOULDER` holds authored values.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `social-act-head-on-shoulder` asks only for the order of the instants. A case has to ask for the cheek on the shoulder through the hold.

# src/templates/interaction/social/AutoMovieMotionHumanSocial.ts#AutoMovieMotionHumanSocial.secretHandshake

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `reachArm` of the right hand with a stage for each beat, and the elbow links and finger sequences that single beats ask for.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The beats in order with their seconds, the width and both ends are parameters. `HAND_BEATS` holds authored values.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `social-act-secret-handshake` asks for the order of three beats. A case has to ask for the contact in each beat, and the elbow and finger beats are not played.

# src/templates/interaction/social/AutoMovieMotionHumanSocial.ts#AutoMovieMotionHumanSocial.dap

## @evidence .agents/skills/contracts/templates.md#primitive-composition

A right palm at the shared meeting with a `Meeting.clasp`, a lean and a `Base.nestle` of the shoulders, and patting strokes of the left palm on the back.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The beats, the pats, the width, the lean and both ends are parameters. The pats time their own phase.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `social-act-dap` asks only for the order of the instants. A case has to ask for joined hands from the grasp on and for the palm on the back.

# src/templates/interaction/social/AutoMovieMotionHumanSocial.ts#AutoMovieMotionHumanSocial.chestBump

## @evidence .agents/skills/contracts/templates.md#primitive-composition

A `Flight.takeoff`, a `Flight.arc` timed in two phases that part at the apex and a `Flight.land` for each, wide arms, a `Base.nestle` of the chests from the apex to the landing and a raised fist.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Both jumps, the rise, the arms, the fist and its side are parameters. `CHEST_BUMP` holds authored values.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `social-act-chest-bump` asks only for the order of the instants. A case has to ask for chests that touch at the apex and for a landing on each mark.

# src/templates/interaction/social/AutoMovieMotionHumanSocial.ts#AutoMovieMotionHumanSocial.highFive

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Both roles of `Touch.highFive` of the kind `highFive`.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The cast, the width and the lengths are parameters.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `social-act-high-five` asks for the order of the instants. The case `touch-high-five-high` asks for joined palms of the same declaration.

# src/templates/interaction/social/AutoMovieMotionHumanSocial.ts#AutoMovieMotionHumanSocial.helpSit

## @evidence .agents/skills/contracts/templates.md#primitive-composition

A `Base.sitDown` of the helped person, and for the helper a palm at the elbow, a palm on the back and a crouch.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The elbow, the seat, the crouch and the lengths are parameters. `HELP_SIT_CROUCH` holds authored values.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `social-act-help-sit` asks only for the order of the instants. A case has to ask for the helped person on the seat and for both palms on the way down.

# src/templates/interaction/social/AutoMovieMotionHumanSocial.ts#AutoMovieMotionHumanSocial.offerArm

## @evidence .agents/skills/contracts/templates.md#primitive-composition

A palm on the own waist, a turn of the trunk to the guest and a nod.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The side, the target, the nod and the lengths are parameters.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `social-act-offer-arm` asks only for the order of the instants. A case has to ask for a forearm across the waist and room at its crook.

# src/templates/interaction/social/AutoMovieMotionHumanSocial.ts#AutoMovieMotionHumanSocial.liftChild

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `Group.bearing` and one `Group.borne` on the key `CHILD_HOLDS.lifted`.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The cast and the lengths are parameters. The key's angles are authored values.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `social-act-lift-child` asks only for the order of the instants and plays an adult as the child. A case has to ask for a child chest to chest with its feet off the floor.

# src/templates/interaction/social/AutoMovieMotionHumanSocial.ts#AutoMovieMotionHumanSocial.hipCarry

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The parts of `liftChild` on the key of one hip, with an added side bend of the bearer.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The side, the lean and the lengths are parameters. `HIP_CARRY_LEAN_DEGREES` is an authored value.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `social-act-hip-carry` asks only for the order of the instants and plays an adult as the child. A case has to ask for a child that stays on the hip through a walk.

# src/templates/interaction/social/AutoMovieMotionHumanSocial.ts#AutoMovieMotionHumanSocial.burpInfant

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `custodyMove` of the infant to the shoulder, with its mouth held against the edge, and patting strokes of the free palm on its back.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The infant, the shoulder, the pats and both ends are parameters. `BURP_PAT_SECONDS` is an authored value.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `social-act-burp` asks only for the order of the instants. A case has to ask for the infant upright at the shoulder and for the palm on its back.

# src/templates/interaction/social/AutoMovieMotionHumanSocial.ts#AutoMovieMotionHumanSocial.rockToSleep

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `custodyCradle` with a sway.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The infant, the arm, the sway and the lengths are parameters.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `social-act-rock` asks only for the order of the instants. A case has to ask for an infant that lies in the crook and swings as stated.

# src/templates/interaction/social/AutoMovieMotionHumanSocial.ts#AutoMovieMotionHumanSocial.crowdNavigate

## @evidence .agents/skills/contracts/templates.md#primitive-composition

A `Base.travel` with the hands, nods, turn or lean of the stated way.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The route, the way with its angles and the lengths are parameters. The leading palm stands the performer's own forearm ahead of the shoulder, a share the template states.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `social-act-crowd` plays `squeezeThrough` and asks only for the order of the instants. A case has to ask for a body that passes both people without touching them, and the other two ways are not played.

# src/templates/interaction/social/AutoMovieMotionHumanSocial.ts#AutoMovieMotionHumanSocial.turnToSpeaker

## @evidence .agents/skills/contracts/templates.md#primitive-composition

A look of the eyes and the head, a turn of the trunk with an optional pivot of the feet, and a face.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The speaker, the face, the way of the body, the lead and the lengths are parameters. `ATTITUDES` holds authored values. The blink of the description belongs to the compiler's gaze and is not declared here.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `social-act-turn-to-speaker` asks only for the order of the instants. A case has to ask for eyes on the speaker before the trunk has turned.

# src/templates/interaction/social/AutoMovieMotionHumanSocial.ts#AutoMovieMotionHumanSocial.doubleTake

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Three looks, a blink, a face, an added turn of the head past the target and an optional backward lean.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Both targets, the face, each length, the overshoot and the recoil are parameters. `DOUBLE_TAKE_SECONDS` and `DOUBLE_TAKE_FACES` hold authored values.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `social-act-double-take` asks only for the order of the instants. A case has to ask for eyes on the target, away and on it again.

# src/templates/interaction/social/AutoMovieMotionHumanSocial.ts#AutoMovieMotionHumanSocial.peek

## @evidence .agents/skills/contracts/templates.md#primitive-composition

A `trunkHead` that brings one cheek past the edge, a palm on the cover and a look of the eyes.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The edge, the hand, the target, the side, the exposure and the lengths are parameters. `PEEK_EXPOSURES` and `COVERT_SECONDS` hold authored values.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `social-act-peek` asks only for the order of the instants. A case has to ask for the stated part of the face past the edge and for a body behind the cover.

# src/templates/interaction/social/AutoMovieMotionHumanSocial.ts#AutoMovieMotionHumanSocial.eavesdrop

## @evidence .agents/skills/contracts/templates.md#primitive-composition

A `trunkHead` that brings the ear to the surface and a palm beside it.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Both places, the ear, the hand and the lengths are parameters.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `social-act-eavesdrop` asks only for the order of the instants. A case has to ask for the ear at the wall through the hold.

# src/templates/interaction/social/AutoMovieMotionHumanSocial.ts#AutoMovieMotionHumanSocial.grappling

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Two plays of `Grappling.grapple` on one clock.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The cast, both blockings and the lengths are parameters.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `grappling-stage-seoi-nage` asks for each actor's accent before that actor settles.
