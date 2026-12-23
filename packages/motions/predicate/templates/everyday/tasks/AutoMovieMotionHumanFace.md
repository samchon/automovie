# src/templates/everyday/tasks/AutoMovieMotionHumanFace.ts#AutoMovieMotionHumanFace.handToFace

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The whole visit is one `Reach.face` over the entered body, on a clock of four phases: there, the stroke, the stay and back. The named arrival, `contact` and `strokeStart` are one instant of that clock.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The seconds, the hand, the region and the kind of touch are passed on as the author gives them. Which surface of the hand goes to the region and how it strokes there are the compiler's.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The suite `AutoMovieMotionHumanFace.contact.test.ts` plays a touch, two covers and two wipes. It asks for one contact, of the named hand with the named region, from the arrival to the release, and for the authored stay. A cup and a phone are played in the hand and as mimes on the same clock. An occupied hand, a prop in the other hand and negative seconds must be refused.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/everyday/tasks/AutoMovieMotionHumanFace.ts#AutoMovieMotionHumanFace.checkWatch

## @evidence .agents/skills/contracts/templates.md#primitive-composition

With a `target` it is one `Reach.arm` of the left wrist. Without one, the wrist, the finger on the sleeve and the return are beats of the shared hand phrase, which declares `Reach.arm` and `Hand.sequence`. The gaze is `Look.at`, the head `Pose.add` and the face `FaceAct.express`.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The place of the wrist and the two shares of the forearm that the finger goes between are the author's, or those of an exported look that the author picks. A reaction adds one beat to the clock and works out no time.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The cases `face-read-watch-neutral`, `face-read-watch-relieved` and `face-read-watch-late` ask for a wrist that rises at least 15 cm and is ahead of the breastbone, for the back of that hand turned up and to the eyes within 30 degrees, and for both eyes on it within 5 degrees. The first one asks for the other finger near the wrist and then 2.5 to 6 cm away from there. The others ask for the smile or the open mouth at `reacted`. `face-check-watch` plays the form with a `target` and asks that the left hand rises and comes back.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/everyday/tasks/AutoMovieMotionHumanFace.ts#AutoMovieMotionHumanFace.rubEyes

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `Reach.arm` brings the pad of the index to the inner corner of the lid and strokes it to the outer corner and back, with touch. `FaceAct.express` shuts that eye before the finger comes.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The hand, the eye, the number of round trips and their seconds are the author's. They go into one repeated stage, so no trip is timed here. The two corners stand 12 mm before the middle of the eye and 12 mm to either side of it for every body. Broken: these are two lengths of one face. Repair: named places on the lid, which the `@todo` in `eyelid.ts` waits for.

- satisfied: false

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The cases `face-rub-eyes` and `face-rub-other-eye` ask, for the eye on the hand's side and for the other one, that the lid is down and the pad within 25 mm of the middle of the eye through the strokes, and that the pad goes out along the lid once for each stroke.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/everyday/tasks/AutoMovieMotionHumanFace.ts#AutoMovieMotionHumanFace.checkPhone

## @evidence .agents/skills/contracts/templates.md#primitive-composition

With a `target` it is `Reach.arm` of the screen, or of the empty hand, and one `Pose.add` of the head. Without one, the phone goes through the shared beat of a handled prop: `Grip.on` for a phone that is taken, or `Reach.arm` and `Custody.place` for one in the hand. The side button is `Hand.driveHeld`, the strokes over the glass are one `Hand.sequence`, and the gaze is `Look.at` on the screen.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The place of the screen, both ends of a stroke and the way back over the glass are frames of the author. The strokes are named by a count and laid on the clock in order. The way of the thumb between them is the compiler's.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `face-scroll-phone` asks for the thumb at the side button at `woken`, for a pad that rises at least 2 cm in each of two strokes, and for both eyes on the screen at the first and the last look. `face-phone-from-pocket` starts with the phone on the front of the thigh, asks for the right hand on it only from `phoneTaken` to `phonePlaced`, for a screen at least 30 cm higher at `atSheet`, and for a phone that is back on the thigh at the end. No cloth of a pocket is played. `face-check-phone` plays the form with a `target` without a phone and asks that the right hand rises and comes back.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/everyday/tasks/AutoMovieMotionHumanFace.ts#AutoMovieMotionHumanFace.recordSmartphoneVideo

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The lens is the effector of one `Reach.arm`, whose goal is a frame aimed at the target. A second hand is `Grip.on` along with it, the taps of the thumb are one `Hand.sequence`, the turn of the trunk is `Trunk.turn` and the gaze `Look.at`.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The template names the target twice, for the lens and for the trunk, and reads its place nowhere. The direction to it, how far the trunk turns and what is left to the arms are the compiler's. The author bounds the turn and says what the feet do.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `face-film-portrait` asks that the line from the screen to the lens stays within 3 degrees of the level direction to a target ahead on the left, that the phone is upright, that the thumb is near the display at both taps, and that the left hand stays off. `face-film-landscape` asks for the same 3 degrees, for the left hand on the phone and for a phone on its side. `face-film-a-walker` films somebody who walks from the right to the left. It asks for a lens that points to the right at first and to the left at the end, and for hips that have turned left. It does not judge how close the lens is to the walker.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/everyday/tasks/AutoMovieMotionHumanFace.ts#AutoMovieMotionHumanFace.selfie

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `Reach.arm` holds the screen, or the grip of an empty hand, at the author's frame over the entered body.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The frame and the seconds are the author's and go unchanged into the reach.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `face-selfie-phone` holds a phone. It asks for the screen at least 35 cm ahead of the nose bridge and 4 to 8 cm above it, turned back to the face within 4 degrees, with the top of the phone up. `face-selfie` is played without a phone and asks that the right hand is higher at `atCamera` than at the start and that both hands end where they began.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/everyday/tasks/AutoMovieMotionHumanFace.ts#AutoMovieMotionHumanFace.photograph

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The screen is held at the bridge of the nose by `Reach.arm`, `Look.aim` turns the lens to the target and `Grip.on` brings the other hand to the support. When the author names no hand, all three are declared for either hand and the holder of the camera selects.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The template names the lens, the target and the axis of the lens. The turn of the camera and the two arms are the compiler's, and so is who holds the camera.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `face-photograph` has a camera in the right hand and names no hand. It asks for the screen at the bridge of the nose at `atCamera` and at the release, for a lens that looks within 4 degrees at a target ahead and a little below, and for the left hand on the camera only in between.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/everyday/tasks/AutoMovieMotionHumanFace.ts#AutoMovieMotionHumanFace.photographPlaying

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The play of `photograph` comes back with one record beside it, which names the grip, the screen, the lens and the support, so that an earlier pickup can take the camera for this use.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The record repeats names and the author's target. The target itself is not read.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The suite `AutoMovieMotionHumanFace.contact.test.ts` compares the record with the sites that `photograph` uses, asks that the target is the author's own object and was never read, and that a holding hand appears only when the author names one. What the play itself does is judged under `photograph`.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/everyday/tasks/AutoMovieMotionHumanFace.ts#AutoMovieMotionHumanFace.smoke

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `Reach.arm` brings the mouthpiece to the lips, or the grip of an empty hand to the author's frame, and keeps it there for the puff.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The seconds of a puff are the author's. Without them the clock draws them between two measured means, which are cited where they are written.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The suite `AutoMovieMotionHumanFace.test.ts` asks for the interval from 1.6 to 2.1 s when the author gives no seconds, for `atMouth` as the decisive instant, and that the compiler admits the declaration. The case `face-smoke` plays a held cigarette and asks for its mouthpiece at the lips from `atMouth` to `release` and for a stay of 1.6 to 2.1 s.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/everyday/tasks/AutoMovieMotionHumanFace.ts#AutoMovieMotionHumanFace.strikeMatchAndSmokeCycle

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Every stage holds a site of the prop, the head of the match, the flame or the filter, as the effector of a `Reach.arm`. The stroke along the strip is a trace stage of it and the shaking a stroke stage. The wheel and the lever of the lighter are `Mechanism.drive` under a thumb of `Hand.sequence`, and so are the taps of the index. A palm beside the flame is one more `Reach.arm`.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Distances along the strip, the lean of the stick on it, the places of flame and palm, the slant of the cigarette and all seconds are the author's. No friction, heat or smoke is worked out, and none is claimed.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The cases `face-strike-match` and `face-strike-match-shielded` ask for the head 2 cm from the middle of the strip at both ends of the stroke, for at least 3.5 cm along it, for the head 9 to 11 cm from the mouth at `lit`, and for a hand that drops as it is shaken out. The second one asks for the left palm 5 to 10 cm from the flame. `face-flick-lighter` asks for the thumb by the wheel and then on the lever, which goes down at least 2.5 mm, with the flame before the mouth. The turn of the wheel is not judged. `face-puff` asks for the filter at the lips for 1.6 to 2.1 s, then for a hand at least 15 cm lower, a head tipped back and rounded lips. `face-tap-ash` asks for the lit end over the floor of the tray and under the filter, and for the index at the cigarette at both taps. How often the match is shaken is not judged.

Unproven: the cases are written, not run, and none judges the turn of the lighter's wheel or how often the match is shaken. Repair: a swing of the head counted between `shaking` and `out` and the way of a site on the wheel, then run them.

- satisfied: false

# src/templates/everyday/tasks/AutoMovieMotionHumanFace.ts#AutoMovieMotionHumanFace.lightCigarette

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `Reach.arm` holds the lighter's site, or the palm, at the author's frame. No contact is stated, because the flame stops short of the lips.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The frame ahead of the lips is the author's and goes unchanged into the reach.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `face-light-cigarette` is played without a lighter and asks that the right palm is off the mouth at `atFlame` and that both hands end where they began. The suite `AutoMovieMotionHumanFace.test.ts` asks that no contact is declared.

Unproven: the cases are written, not run, and no case holds a lighter. Repair: play it with a held lighter whose flame stands off the lips by the authored way, then run them.

- satisfied: false

# src/templates/everyday/tasks/AutoMovieMotionHumanFace.ts#AutoMovieMotionHumanFace.applyLipstick

## @evidence .agents/skills/contracts/templates.md#primitive-composition

A bare index, or a held tip, is brought to the lips and taken to the author's place and back by one `Reach.arm`: as one repeated stroke of the hand, or as goal stages from place to place of a held tool, because the compiler refuses a held tool in a stroke between two places that move with the body. The `@todo` in `toolRounds.ts` names that. `Contact.hold` states the contact of a bare hand.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The end of the stroke, the number of round trips and their seconds are the author's. For a held tool the seconds are shared out evenly over the ways, which the documentation says.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `face-apply-lipstick` asks a bare index, and `face-lip-brush` a held brush, for the tip on the mouth at `atMouth` and for one way of at least 2 cm along the lips and back for each stroke. The brush is on the mouth again at `taskEnd`.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/everyday/tasks/AutoMovieMotionHumanFace.ts#AutoMovieMotionHumanFace.applyCream

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Each hand is made flat by `Hand.shape`, brought to its cheek and stroked by one `Reach.arm`, and in contact by `Contact.hold`.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The far end of each hand's stroke is a frame of the author. The two hands are declared alike and nothing is mirrored by a sum.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `face-apply-cream` asks for each palm on its own cheek at `atFace` and at `taskEnd`, for one way of at least 2 cm up the cheek and back for each stroke, and for hands that end where they began. The suite `AutoMovieMotionHumanFace.test.ts` asks for the two declared contacts and for both hands free at the start.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/everyday/tasks/AutoMovieMotionHumanFace.ts#AutoMovieMotionHumanFace.blowNose

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The bow is one `Pose.add` of the head, the hand or the tissue one `Reach.arm` to the nose, and the contact of a bare hand `Contact.hold`.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The degrees of the bow and the seconds are the author's. The hand follows the bowed nose because its target is the nose itself.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `face-blow-nose` asks for the right palm on the nose and a head bent at least 15 degrees at `atNose`, and for hands that end where they began. `face-blow-nose-tissue` holds a tissue and asks for it at the nose until the release. The suite `AutoMovieMotionHumanFace.test.ts` asks for the declared degrees of the bow.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/everyday/tasks/AutoMovieMotionHumanFace.ts#AutoMovieMotionHumanFace.fanSelf

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `Reach.arm` holds a site of the fan, or the palm, beside the face and takes it to the author's second place and back: a repeated stroke of the palm, or goal stages of a held fan.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Both places, the number of round trips and their seconds are the author's. For a held fan the seconds are shared out evenly over the ways.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `face-fan-held` holds a paddle fan. It asks for five ways of at least 8 cm from the face and back, for a blade turned to the face within 5 degrees and between 12 and 36 cm from the nose, and for the hand below it. `face-fan-self` is played with the bare palm and asks that it rises, that it is at least 5 cm away half a round trip later, and that both hands end where they began. The suite `AutoMovieMotionHumanFace.test.ts` asks for the declared number of round trips.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false
