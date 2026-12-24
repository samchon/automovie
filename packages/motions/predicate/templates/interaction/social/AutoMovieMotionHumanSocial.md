# src/templates/interaction/social/AutoMovieMotionHumanSocial.ts#AutoMovieMotionHumanSocial.whisper

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The play of `Touch.kiss` at the partner's ear. With a shield it adds a palm beside the mouth and a hollow hand, and with a line the speech from the moment the mouth is there.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The ear, the gap, the shielding hand, the line and the lengths are parameters. The shield stands the performer's own hand breadth from the mouth, a share the template states. `SHIELD_CURL_DEGREES` is an authored bend of a hand that touches nothing.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `social-whisper` asks for the mouth at the partner's ear from `ready` to `relax`. `social-act-whisper-listen` asks for the stated gap between them, for the palm beside the mouth no further than a hand's length and for bent fingers. `social-act-whisper-line` asks for a mouth that is shut as it comes to the ear, open at the vowel of the word and shut after it, and that keeps the gap while it speaks.

Unproven: they are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/interaction/social/AutoMovieMotionHumanSocial.ts#AutoMovieMotionHumanSocial.whisperListen

## @evidence .agents/skills/contracts/templates.md#primitive-composition

A lean of the trunk to the whisperer and a tilt of the head.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The target, both angles, the side and the lengths are parameters.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `social-act-whisper-listen` asks for the stated lean of the chest and for a head that tips to the stated side.

Unproven: it is written, not run. Repair: run it when the engine is finished.

- satisfied: false

# src/templates/interaction/social/AutoMovieMotionHumanSocial.ts#AutoMovieMotionHumanSocial.cheekKiss

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The play of `Touch.kiss`, or, with a style, a face with closed eyes, a `trunkHead` to the cheek and to the other one, a tilt and both palms on the partner.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The cheek, the style, the crossing and the lengths are parameters. `KISSES`, `KISS_FRAMINGS` and `KISS_CROSS_SECONDS` hold authored values, and the tilt goes to the left, as its description says.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `social-cheekKiss` asks for the mouth on the cheek through the hold. `social-act-kiss-cheek` and `-double` ask for the mouth on each cheek in turn, for the pucker, for shut eyes of both and for both palms on the shoulders. `social-act-kiss-cheek-moving` asks for the mouth on a cheek that goes 8 cm aside during the hold.

Unproven: they are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/interaction/social/AutoMovieMotionHumanSocial.ts#AutoMovieMotionHumanSocial.foreheadKiss

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The parts of `cheekKiss` at the forehead.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The partner, the style and the lengths are parameters.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The cases `social-foreheadKiss` and `social-act-kiss-forehead` ask for the mouth on the forehead through the hold, the second one also for the pucker, the shut eyes and the palms.

Unproven: they are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/interaction/social/AutoMovieMotionHumanSocial.ts#AutoMovieMotionHumanSocial.lipKiss

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The parts of `cheekKiss` at the mouth.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The partner, the style and the lengths are parameters.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The cases `social-act-lip-kiss` and `social-act-lip-kiss-passionate` ask for joined mouths through the hold, for the pucker, the shut eyes, the palms on the cheeks or the waist, a head that rolls and noses that lie beside each other.

Unproven: they are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/interaction/social/AutoMovieMotionHumanSocial.ts#AutoMovieMotionHumanSocial.receiveKiss

## @evidence .agents/skills/contracts/templates.md#primitive-composition

A face with closed eyes and an added pitch of the head.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The pitch, the lead of the eyes and the lengths are parameters. `KISSED_CHIN_DEGREES` is an authored value.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The cases of the three kisses play it. They ask for shut lids from the touch on and for a chin raised by the stated angle.

Unproven: they are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/interaction/social/AutoMovieMotionHumanSocial.ts#AutoMovieMotionHumanSocial.handKiss

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One reach of each role through a low and a high shared meeting, and for the kisser a `trunkHead` to the back of the hand, a bow and closed eyes.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The hands, the width, the bow, the style and the lengths are parameters, and `HAND_KISS` holds authored values. The heights of both meetings, waist and chest, are stated in the template.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `social-act-hand-kiss` asks for joined palms, for the mouth on the back of the hand, for a hand that rises to the chest, for the stated bow, the pucker and shut eyes.

Unproven: it is written, not run. Repair: run it when the engine is finished.

- satisfied: false

# src/templates/interaction/social/AutoMovieMotionHumanSocial.ts#AutoMovieMotionHumanSocial.shoulderPat

## @evidence .agents/skills/contracts/templates.md#primitive-composition

A palm that stays on its target and one repeated stroke from it, with an optional squeeze of the hand and an optional nod.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The count, the clearance, the squeeze, the nod and the lengths are parameters.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The cases `social-shoulderPat` and `social-act-shoulder-pat` ask for the palm on the shoulder at every pat and for the stated clearance between two of them, so they count the pats. The second one asks for the squeeze and the nod.

Unproven: they are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/interaction/social/AutoMovieMotionHumanSocial.ts#AutoMovieMotionHumanSocial.backRub

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One trace of the palm along a path on the back and a lean to it.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The path, its seconds, the lean and the lengths are parameters. `BACK_RUBS` holds authored values.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `social-act-back-rub` asks for a palm that keeps the circle's radius through every half turn, `social-act-back-rub-vertical` for the length of every stroke, and both for the lean.

Unproven: they are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/interaction/social/AutoMovieMotionHumanSocial.ts#AutoMovieMotionHumanSocial.handSqueeze

## @evidence .agents/skills/contracts/templates.md#primitive-composition

A palm brought to the partner's hand, one `handSequence` that presses and eases, and a nod.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Both hands, the face of the partner's hand, the accent, the nod and the lengths are parameters.

Broken: `ROUND_HAND` and `HAND_ACCENTS` lay the fingers round another hand by joint angles, which fit an average hand. The missing capability is a grip whose force rises and falls over a window. Repair, as the `@todo` there says: the fingers close until they meet the hand, and the accent states the force of its press.

- satisfied: false

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `social-act-hand-squeeze` asks for the order of the presses, for the palm on the back of the hand, for fingers that close further in each press and for the nod.

Unproven: it is written, not run. Repair: run it when the engine is finished.

- satisfied: false

# src/templates/interaction/social/AutoMovieMotionHumanSocial.ts#AutoMovieMotionHumanSocial.flickOff

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The play of `Touch.touch` with the pad of the index finger and one stroke to a second frame.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The side, both frames, the delay and the lengths are parameters. The stroke lasts for the hold.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `social-flickOff` asks for the finger pad on the shoulder at `ready` and at the stated far end halfway to `strokeEnd`.

Unproven: it is written, not run. Repair: run it when the engine is finished.

- satisfied: false

# src/templates/interaction/social/AutoMovieMotionHumanSocial.ts#AutoMovieMotionHumanSocial.comfort

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The play of `Touch.touch` with one palm.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The side, the target, the delay and the lengths are parameters. The palm may turn about the normal of the target, which the template states.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `social-comfort` asks for the palm on the shoulder through the hold. `social-comfort-moving` asks the same of a shoulder that moves aside as the hand comes to it and goes on under the palm. That the hand follows it later by the stated delay is not asked.

Unproven: the delay, and the cases, which are written, not run. Repair: a promise in `companyFeatures.ts` that compares two delays before the touch, and a run when the engine is finished.

- satisfied: false

# src/templates/interaction/social/AutoMovieMotionHumanSocial.ts#AutoMovieMotionHumanSocial.firmPress

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The play of `Touch.touch` with one flat palm.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The parameters are those of `comfort`.

Broken: the description says that the palm presses, and nothing declares how hard. The missing capability is the force of a touch on another body. Repair, as the `@todo` there says: state newtons, which the lean of the one and the give of the other answer.

- satisfied: false

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `social-firmPress` asks for the palm on the shoulder through the hold and for fingers straighter than at rest.

Unproven: the pressure, and the case, which is written, not run. Repair: ask for the press once it is declared, and run it when the engine is finished.

- satisfied: false

# src/templates/interaction/social/AutoMovieMotionHumanSocial.ts#AutoMovieMotionHumanSocial.fistBump

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The play of `Touch.highFive` of the kind `fistBump`.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The cast, the role, the width and the lengths are parameters.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `social-fistBump` asks for joined fists at one shared second.

Unproven: it is written, not run. Repair: run it when the engine is finished.

- satisfied: false

# src/templates/interaction/social/AutoMovieMotionHumanSocial.ts#AutoMovieMotionHumanSocial.lowFive

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The play of `Touch.highFive` of the kind `lowFive`.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The parameters are those of `fistBump`.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `social-lowFive` asks for joined palms at one shared second. The test beside the file asks for the height of the hips and for a refusal of a distant partner.

Unproven: they are written, not run in this state. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/interaction/social/AutoMovieMotionHumanSocial.ts#AutoMovieMotionHumanSocial.pinkyPromise

## @evidence .agents/skills/contracts/templates.md#primitive-composition

A reach of the little finger, to the carrying place for the initiator and to the partner's finger for the responder, one `handSequence` of the hook, and the initiator's repeated bounce.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The role, the bounces with their metres, the hook, the press and the lengths are parameters, and `PINKY_PROMISE` holds authored values.

Broken: `PINKY_HOOK` bends the little finger round another one by joint angles. A `handClose` with the joining `hooked` bends the finger after the wrist is fitted, so the goal on its pad would hold the pad of the open finger. Repair, as the `@todo` there says: state that joining once a hand goal reads the fingers of a closure.

- satisfied: false

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `social-act-pinky` asks for little fingers that stay together from `meet` to `rebound`, for every bounce by its stated metres and for joined thumbs in the press.

Unproven: it is written, not run. Repair: run it when the engine is finished.

- satisfied: false

# src/templates/interaction/social/AutoMovieMotionHumanSocial.ts#AutoMovieMotionHumanSocial.bump

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Both roles of `fistBump`.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The parameters of `fistBump` pass through.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `social-bump-window` asks for joined fists at one second and for a meeting inside the stated window.

Unproven: it is written, not run. Repair: run it when the engine is finished.

- satisfied: false

# src/templates/interaction/social/AutoMovieMotionHumanSocial.ts#AutoMovieMotionHumanSocial.toast

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Both roles of `Touch.highFive` of the kind `toast`.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The cast with its glasses, the width and the lengths are parameters.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `social-toast-mimed` asks for joined fists at one shared second. `social-toast-glasses` asks for two rims that meet at one shared second above the hips, one glass in a right hand and one in a left, and for both glasses in their hands to the end.

Unproven: they are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/interaction/social/AutoMovieMotionHumanSocial.ts#AutoMovieMotionHumanSocial.toastAll

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The contacts of any number of `toast` pairs on one clock.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Every pair with its glasses, width and meeting, and the lengths, are parameters. The place of each pair is the author's, and nothing sets people on a circle.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `social-toast-of-six` asks for the fists of three pairs at the point between each, all at one second. The test beside the file asks for six roles on one clock. Unproven: they are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/interaction/social/AutoMovieMotionHumanSocial.ts#AutoMovieMotionHumanSocial.toastOfFour

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The contacts of two `toast` pairs on one clock of four roles.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Both pairs with their widths and meetings, and the lengths, are parameters.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `social-toast-of-four-at` asks for the fists of each pair at the point between them, all at one second. The test beside the file asks for each pair's own rims.

Unproven: the case is written, not run. Repair: run it when the engine is finished.

- satisfied: false

# src/templates/interaction/social/AutoMovieMotionHumanSocial.ts#AutoMovieMotionHumanSocial.hug

## @evidence .agents/skills/contracts/templates.md#primitive-composition

A palm for each stated arm, resting, patting or rubbing, a `Meeting.link` for the forearms that lie on the partner, a `Base.nestle` of the chests, and the stated lean, sway, head and steps.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Every part of the style is a parameter, and an omitted part is absent, except the arms, which are both palms on the back, as their description says. `HUGS` holds authored values.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `social-hug` asks for both palms on the partner's upper and lower back through the hold. The cases `social-act-hug-*` of the five styles ask for every palm and forearm where the style lays it, for its pats and its rubbing circles, for the gap of the chests, the lean, the heads and both ends of a sway. `social-act-hug-from-afar` asks for the steps of both.

Unproven: they are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/interaction/social/AutoMovieMotionHumanSocial.ts#AutoMovieMotionHumanSocial.shoulderClasp

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The parts of `hug` with one palm of each partner, of the stated side, on the other's opposite shoulder.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The cast, the side, the delay and the lengths are parameters.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The cases `social-shoulderClasp` and `-left` ask for the palm of each partner on the other's opposite shoulder through the hold.

Unproven: they are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/interaction/social/AutoMovieMotionHumanSocial.ts#AutoMovieMotionHumanSocial.rockPaperScissors

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Each player's hand is the shared round of a hand game, `signRound`, which `AutoMovieMotionHumanPlay` plays alone: the raised and lowered fist, the thrown sign and the other palm under it where the author asks for that. Two gazes and one face lie beside it, on one clock that both agree on.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Hands, signs, the number of pumps, the places and the seconds are parameters, and `ROUNDS` has authored places in shares of the player's own shoulder, forearm and hand. Which sign beats which is a table of the game, read to choose the face of the outcome.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The cases `social-rock-paper-scissors-open` and `social-rock-paper-scissors-onPalm` ask for the three pumps in order, for both signs at the same second, for bent and straight fingers of each sign, for the grin of the winner and the wince of the loser and, in the second one, for the fist on the palm. The test beside the file asks for the face of each of the three outcomes and for a fist that stands over the palm by the player's own hand.

Unproven: they are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/interaction/social/AutoMovieMotionHumanSocial.ts#AutoMovieMotionHumanSocial.armWrestle

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Both roles of `armWrestleRole`.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The parameters of `armWrestleRole` pass through.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `social-arm-wrestle-one-wins-left-handed` takes both roles from one call and asks what the cases of `armWrestleRole` ask.

Unproven: it is written, not run. Repair: run it when the engine is finished.

- satisfied: false

# src/templates/interaction/social/AutoMovieMotionHumanSocial.ts#AutoMovieMotionHumanSocial.armWrestleRole

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `reachArm` through the shared meeting, turned about the line between both elbows, with an elbow braced on the table and one `Meeting.clasp`.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The table, the pads, the side, the sway with its reversals, the pin, the winner and the lengths are parameters. Each reversal states its second from `go`, and the compiler subtracts.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The cases `social-arm-wrestle-*` ask for joined palms, for the stated seconds of each phase and for a clasp that lies on the side of the one who is ahead at each reversal and at the pin, for either winner and for left arms. The test beside the file asks for elbows on the table.

Unproven: they are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/interaction/social/AutoMovieMotionHumanSocial.ts#AutoMovieMotionHumanSocial.thumbWrestle

## @evidence .agents/skills/contracts/templates.md#primitive-composition

A palm brought to the shared meeting, one `Meeting.clasp` and one repeated stroke of the joined hands. The description says that the contest of the thumbs is not declared.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The side, the width, the amplitude, the count, its seconds and the lengths are parameters.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The cases `social-thumb-wrestle` and `social-thumb-wrestle-left` ask for joined palms from the clasp to the release, for the stated seconds of pumping and for every pump by its amplitude.

Unproven: they are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/interaction/social/AutoMovieMotionHumanSocial.ts#AutoMovieMotionHumanSocial.carry

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `Group.bearing` for each bearer and one `Group.borne`.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The cast, the hold's key and the lengths are parameters.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`rescueCarry` returns this function's plays unchanged for its carried styles. Through it `social-rescue-over-shoulder` asks for a body off the floor across the shoulders of one bearer, and `social-rescue-two-person-seat` for one that sits on the clasped hands of two. Both ask for every hold from the lift to the set-down and for both feet on the floor at the end.

Unproven: they are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/interaction/social/AutoMovieMotionHumanSocial.ts#AutoMovieMotionHumanSocial.helpUp

## @evidence .agents/skills/contracts/templates.md#primitive-composition

A grip of each on the other's palm, a crouch and a backward lean of the helper, and a `Base.standUp` from a seat or a `Base.getUp` from the floor of the helped person.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The hand, the seat or the floor with its postures, the counterweight and the lengths are parameters. The depth is an angle of the knees, so it fits every helper.

Broken: `HELP_COUNTER` leans and bends the helper for a pull that nothing exerts, and `HELP_POSTURES` gathers the helped person by joint angles. The missing capability is the load of a grip on another body. Repair, as the `@todo` there says: the lean and the bend follow from the weight the grip takes over.

- satisfied: false

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The cases `social-act-help-up-seat` and `-floor` ask for both grips from the clasp to standing, for hips that rise and a helped person on the feet at the end, and for the helper's bent knees and backward lean.

Unproven: they are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/interaction/social/AutoMovieMotionHumanSocial.ts#AutoMovieMotionHumanSocial.supportWalk

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The play of `supportedWalk` and two plays of `supportingWalk`.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The cast, the route, the sites and the lengths are parameters.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `social-support-walk` asks for a walk before its release, for a helped person at the end of the route at that release, and, all the way between the two, for a forearm of the helped person on each helper, a hand of each helper around a wrist and the other one on the back. The tests beside the file ask for six contacts and for a refusal of a shoulder out of reach.

Unproven: the case is written, not run. Repair: run it when the engine is finished.

- satisfied: false

# src/templates/interaction/social/AutoMovieMotionHumanSocial.ts#AutoMovieMotionHumanSocial.supportedWalk

## @evidence .agents/skills/contracts/templates.md#primitive-composition

A `Base.travel` and one `Meeting.link` for the forearm on each helper's shoulder.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The parameters are those of `supportWalk`. The first helper is on the left and the second on the right, which the template states.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The test beside the file asks for the forearms' contacts. The case `social-support-walk` plays it through `supportWalk`.

Unproven: the case is written, not run. Repair: run it when the engine is finished.

- satisfied: false

# src/templates/interaction/social/AutoMovieMotionHumanSocial.ts#AutoMovieMotionHumanSocial.supportingWalk

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `Meeting.link` that follows the helped person's action, with a grip on the wrist and a palm on the back.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The parameters are those of `supportWalk`.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The test beside the file asks for two helpers with different wrists on one walk. The case `social-support-walk` plays it through `supportWalk` and asks for the grip and the palm of each.

Unproven: the case is written, not run. Repair: run it when the engine is finished.

- satisfied: false

# src/templates/interaction/social/AutoMovieMotionHumanSocial.ts#AutoMovieMotionHumanSocial.supportWalkAlone

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The parts of `supportWalk` with one helper.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The side, the route and the lengths are parameters. `WALK_SITES` names the places of each side.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The cases `social-act-walk-alone` and `-left` ask for both people along the way to its end, for the forearm on the helper and both of the helper's hands on the helped person.

Unproven: they are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/interaction/social/AutoMovieMotionHumanSocial.ts#AutoMovieMotionHumanSocial.handHold

## @evidence .agents/skills/contracts/templates.md#primitive-composition

A reach of each to the shared meeting. The fingers close round the other hand or between its fingers, hang at rest, or keep authored angles in one `handSequence` with their pulse.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The side of the first one, the fingers, the width and the lengths are parameters. Wrapped and laced fingers close until they meet the other hand, and the author names the hand whose index finger lies outermost.

Broken: a hold with a pulse keeps the angles of `LACED_DIGITS`, and those of `HAND_ACCENTS` press them. The compiler has no grip whose force changes. Repair, as the `@todo`s at `ROUND_HAND` and `LACED_DIGITS` say: the joining with the force of a press.

- satisfied: false

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The cases `social-act-hand-hold` and `-left` ask for joined palms and for the squeeze or the thumb of a pulse, `-wrapped` for fingers that close on both sides and `-loose` for fingers that stay as they were. `-laced-first` and `-laced-second` ask for the fingers of the two hands in turn from the thumbs down, beginning with the named hand. The test beside the file asks for one joining stated by both hands.

Unproven: they are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/interaction/social/AutoMovieMotionHumanSocial.ts#AutoMovieMotionHumanSocial.handHoldWalk

## @evidence .agents/skills/contracts/templates.md#primitive-composition

A walk of the leader and a follower linked to it, each with a grip on the other's palm and with the fingers of `handHold`.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The route, the side, the fingers and the lengths are parameters. `HAND_WALK_SWING` is an authored share for the route. Wrapped and laced fingers close until they meet the other hand.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `social-act-hand-walk` asks for both people along the way to its end and for each hand in the other all the while. `social-act-hand-walk-in-step` states the leader's six footfalls and asks for a landing of the leader on each, for one of the follower within 0.4 of a step of each, and for no other landing of either.

Unproven: they are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/interaction/social/AutoMovieMotionHumanSocial.ts#AutoMovieMotionHumanSocial.armInArmWalk

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The linked walk of `handHoldWalk` with forearms that bear on each other and the host's palm on the own waist.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The route, the side and the lengths are parameters.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `social-act-arm-in-arm` asks for both people along the way to its end, for the host's palm on the waist, and for both forearms and the guest's hand on the other.

Unproven: it is written, not run. Repair: run it when the engine is finished.

- satisfied: false

# src/templates/interaction/social/AutoMovieMotionHumanSocial.ts#AutoMovieMotionHumanSocial.headOnShoulder

## @evidence .agents/skills/contracts/templates.md#primitive-composition

A cheek laid on the shoulder for the one who rests, with an optional lean and tilt, and a lowered shoulder with an optional arm and an optional cheek for the one who supports.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The shoulder, the added lean, the give, both options and the lengths are parameters. The contact of the cheek decides how far the spine, the neck, the knees and the heels go, for any two bodies. `HEAD_ON_SHOULDER` holds an authored hold and give.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `social-act-head-on-shoulder` asks for the cheek on the shoulder, for the arm and the other cheek and for the stated lean. The cases `-m-tall` and `-f-small` ask for the contact with a taller and a shorter rester and no lean. That a head comes to a shoulder by its contact, and a stated lean is added to it, is asked by the test beside the file.

Unproven: they are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/interaction/social/AutoMovieMotionHumanSocial.ts#AutoMovieMotionHumanSocial.secretHandshake

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `reachArm` of the stated hand with a stage for each beat, and the elbow links and finger sequences that single beats ask for.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The beats in order with their seconds, the side, the width and both ends are parameters. In `HAND_BEATS` the snap begins with the pad of the middle finger on that of the thumb and ends at authored angles, and the fist that springs open touches nothing.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The cases `social-act-secret-handshake` and `-left` ask for the contact of each beat of palms, fists, backs, a shoulder and elbows, and for the fingers that open and snap.

Unproven: they are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/interaction/social/AutoMovieMotionHumanSocial.ts#AutoMovieMotionHumanSocial.dap

## @evidence .agents/skills/contracts/templates.md#primitive-composition

A palm of the stated side at the shared meeting with a `Meeting.clasp`, a lean and a `Base.nestle` of the shoulders, and patting strokes of the other palm on the back.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The beats, the pats, the side, the width, the lean and both ends are parameters. The pats time their own phase.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The cases `social-act-dap` and `-left` ask for joined hands from the slap on, for shoulders together, for every pat on the back and for the lean.

Unproven: they are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/interaction/social/AutoMovieMotionHumanSocial.ts#AutoMovieMotionHumanSocial.chestBump

## @evidence .agents/skills/contracts/templates.md#primitive-composition

A `Flight.takeoff`, a `Flight.arc` timed in two phases that part at the apex and a `Flight.land` for each, wide arms, a `Base.nestle` of the chests from the apex to the landing and a raised fist.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Both jumps, the rise, the arms, the fist and its side are parameters. `CHEST_BUMP` holds authored values, and its angles place arms that touch nothing.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `social-act-chest-bump` asks for chests that touch at the apex, for both in the air by the stated rise, for a landing on each mark without a turn and for a fist over the shoulder.

Unproven: it is written, not run. Repair: run it when the engine is finished.

- satisfied: false

# src/templates/interaction/social/AutoMovieMotionHumanSocial.ts#AutoMovieMotionHumanSocial.highFive

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Both roles of `Touch.highFive` of the kind `highFive`.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The cast, the width and the lengths are parameters.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `social-act-high-five` asks for joined palms above the chin at `meet`.

Unproven: it is written, not run. Repair: run it when the engine is finished.

- satisfied: false

# src/templates/interaction/social/AutoMovieMotionHumanSocial.ts#AutoMovieMotionHumanSocial.helpSit

## @evidence .agents/skills/contracts/templates.md#primitive-composition

A `Base.sitDown` of the helped person, and for the helper a palm at the elbow, a palm on the back and a crouch.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The elbow, the seat, the crouch and the lengths are parameters. The depth is an angle of the knees, so it fits every helper. `HELP_SIT_CROUCH` holds authored values.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `social-act-help-sit` asks for both palms from `steadied` to `seated`, for the helper's bent knees at the contact and for the helped person on the seat at the end.

Unproven: it is written, not run. Repair: run it when the engine is finished.

- satisfied: false

# src/templates/interaction/social/AutoMovieMotionHumanSocial.ts#AutoMovieMotionHumanSocial.offerArm

## @evidence .agents/skills/contracts/templates.md#primitive-composition

A palm on the own waist, a turn of the trunk to the guest and a nod.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The side, the target, the nod and the lengths are parameters.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `social-act-offer-arm` asks for the palm on the waist, for a chest turned to the guest, for the nod and for room between the elbow and the ribs.

Unproven: it is written, not run. Repair: run it when the engine is finished.

- satisfied: false

# src/templates/interaction/social/AutoMovieMotionHumanSocial.ts#AutoMovieMotionHumanSocial.liftChild

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `Group.bearing` and one `Group.borne` on the key `CHILD_HOLDS.lifted`.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The cast and the lengths are parameters.

Broken: the key wraps the child's legs round the bearer by joint angles, which fit one pair of bodies. The missing capability is a borne leg that closes until it meets the bearer. Repair, as the `@todo` at `CHILD_HOLDS` says: such a closing leg in place of `legs`.

- satisfied: false

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `social-act-lift-child` asks for a borne person off the floor with the belly on the bearer's chest and both of the bearer's hands on it, and for both feet on the floor at the end.

Unproven: the smallest adult plays the child, because the survey of bodies has none, and the case is written, not run. Repair: a child's body in the survey, and a run when the engine is finished.

- satisfied: false

# src/templates/interaction/social/AutoMovieMotionHumanSocial.ts#AutoMovieMotionHumanSocial.hipCarry

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The parts of `liftChild` on the key of one hip, with an added side bend of the bearer.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The side, the lean and the lengths are parameters. `HIP_CARRY_LEAN_DEGREES` is an authored value.

Broken: the angles of the child's legs, as in `liftChild`. Repair: the closing leg named there.

- satisfied: false

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The cases `social-act-hip-carry` and `-right` ask for a borne person off the floor with a thigh on the bearer's hip and the bearer's hand on it, and for a trunk that leans to the empty side. `social-act-hip-carry-walk` lays it over a walk of 1.8 m between the lift and the set-down, and asks for the way of both and for the same contacts all along it.

Unproven: the smallest adult plays the child, because the survey of bodies has none, and the cases are written, not run. Repair: a child's body in the survey, and a run when the engine is finished.

- satisfied: false

# src/templates/interaction/social/AutoMovieMotionHumanSocial.ts#AutoMovieMotionHumanSocial.burpInfant

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `custodyMove` of the infant to the shoulder, with its mouth held against the edge, and patting strokes of the free palm on its back.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The infant, the shoulder, the pats and both ends are parameters. `BURP_PAT_SECONDS` is an authored value.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `social-act-burp` asks for an infant that stays in the hand, upright with its mouth at the shoulder, and for every pat on its back.

Unproven: it is written, not run. Repair: run it when the engine is finished.

- satisfied: false

# src/templates/interaction/social/AutoMovieMotionHumanSocial.ts#AutoMovieMotionHumanSocial.rockToSleep

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `custodyCradle` with a sway.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The infant, the arm, the sway and the lengths are parameters.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `social-act-rock` asks for an infant that stays in the arms with a palm at its nape and goes from side to side by twice the stated amplitude.

Unproven: it is written, not run. Repair: run it when the engine is finished.

- satisfied: false

# src/templates/interaction/social/AutoMovieMotionHumanSocial.ts#AutoMovieMotionHumanSocial.crowdNavigate

## @evidence .agents/skills/contracts/templates.md#primitive-composition

A `Base.travel` with the hands, nods, turn or lean of the stated way.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The route, the way with its angles and the lengths are parameters. The leading palm stands the performer's own forearm ahead of the shoulder, a share the template states.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The cases `social-act-crowd`, `-yield` and `-push` play the three ways. They ask for the end of the route, for a body side on with a leading palm and two nods, for the near shoulder turned away with a nod, and for the forearm across the chest with a lean ahead. The first one asks that chest and back pass both people with room to spare.

Unproven: they are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/interaction/social/AutoMovieMotionHumanSocial.ts#AutoMovieMotionHumanSocial.turnToSpeaker

## @evidence .agents/skills/contracts/templates.md#primitive-composition

A blink, a look of the eyes and the head, a turn of the trunk with an optional pivot of the feet, and a face.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The speaker, the face, the way of the body, the lead with the shutting lids in it and the lengths are parameters. The compiler cuts the lead at the shut lids and refuses a blink longer than it. `ATTITUDES` holds authored values.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `social-act-turn-to-speaker` asks for shut lids within the lead, for eyes on the speaker while the hips still face ahead, for hips that follow and for the face. `social-act-turn-to-speaker-feet-kept` asks for a chest that turns over feet that stay. The test beside the file asks for a blink that ends when the trunk starts.

Unproven: they are written, not run, and the compiler refuses `feet: "pivot"` today. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/interaction/social/AutoMovieMotionHumanSocial.ts#AutoMovieMotionHumanSocial.doubleTake

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Three looks, a blink, a face, an added turn of the head past the target and an optional backward lean.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Both targets, the face, each length, the overshoot and the recoil are parameters. `DOUBLE_TAKE_SECONDS` and `DOUBLE_TAKE_FACES` hold authored values.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `social-act-double-take` asks for eyes on the target, away and on it again, for shut lids between, for a head that goes past by the stated angle, for the face and for the recoil.

Unproven: it is written, not run. Repair: run it when the engine is finished.

- satisfied: false

# src/templates/interaction/social/AutoMovieMotionHumanSocial.ts#AutoMovieMotionHumanSocial.peek

## @evidence .agents/skills/contracts/templates.md#primitive-composition

A `trunkHead` that brings one cheek past the edge, a palm on the cover and a look of the eyes.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The edge, the hand, the target, the side, the exposure and the lengths are parameters. `PEEK_EXPOSURES` and `COVERT_SECONDS` hold authored values.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `social-act-peek` asks for the cheek the stated way past the edge, for the palm on the cover, for eyes on the target and for a face behind the edge before and after it, and for the near hip and the near sole behind the edge all the while. The near shoulder comes out with the leaning head, so it is not asked.

Unproven: it is written, not run. Repair: run it when the engine is finished.

- satisfied: false

# src/templates/interaction/social/AutoMovieMotionHumanSocial.ts#AutoMovieMotionHumanSocial.eavesdrop

## @evidence .agents/skills/contracts/templates.md#primitive-composition

A `trunkHead` that brings the ear to the surface and a palm beside it.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Both places, the ear, the hand and the lengths are parameters.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `social-act-eavesdrop` asks for the ear and the palm on the wall through the hold.

Unproven: it is written, not run. Repair: run it when the engine is finished.

- satisfied: false

# src/templates/interaction/social/AutoMovieMotionHumanSocial.ts#AutoMovieMotionHumanSocial.grappling

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Two plays of `Grappling.grapple` on one clock.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The cast, both blockings and the lengths are parameters.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `grappling-stage-seoi-nage` asks for each actor's accent before that actor settles, which is the order of the clock alone.

Unproven: what either actor does. Repair: ask for the thrown body off the floor and on it in `grapplingFeatures.ts`, and run it when the engine is finished.

- satisfied: false
