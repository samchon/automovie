# src/templates/everyday/tasks/AutoMovieMotionHumanExpression.ts#AutoMovieMotionHumanExpression.laugh

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One pose of the jaw, the shoulders and the chest for each pulse, a face over all of them, an optional hand by `Reach.face` and an optional spoken line.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Each pulse states its seconds, its peak and its angles, and the face, the hand and the line are parameters. `LAUGHS` holds authored values.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The six `distress-laugh-*` cases of the styles ask for a smile at the first note that is gone at the end and for shoulders that jump once on each note, `distress-laugh-covered` for the smile and the palm on the mouth from `voice` to `recover`, and `distress-laugh-speaking` for a jaw open on the line. `expression-laugh` asks for the order and a standing end.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/everyday/tasks/AutoMovieMotionHumanExpression.ts#AutoMovieMotionHumanExpression.cry

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The pulses of `laugh` without the jaw, a face, and up to two hands on the cheeks by `Reach.face`. A held tissue is taken along the lid by the goal stages of one `Reach.arm`, one way out on each sob.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The pulses, the face, the line and what the hands do are parameters. A hand goes to the cheek or the eye of its own side. `CRIES` holds authored values. Broken: the wiped lid is 12 mm before the middle of the eye and 24 mm long on every face. Repair: named places on the lid, which the `@todo` in `eyelid.ts` waits for.

- satisfied: false

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The cases `distress-cry-sniffle`, `-quiet`, `-sob` and `-breakdown` each ask for one channel of their face at the first sob, and the last one for both palms on their cheeks and shoulders that shake on each sob. `distress-cry-cheek` asks for the named palm on its cheek, `distress-cry-wipe` for a held tissue within 25 mm of the eye and one way out along the lid on each sob, and `distress-cry-speaking` for a jaw open on the line. `expression-cry` asks for the order and a standing end.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/everyday/tasks/AutoMovieMotionHumanExpression.ts#AutoMovieMotionHumanExpression.vocalize

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One held pose of the jaw and the head, a face, up to two hands cupped at the cheeks and an optional spoken line.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The angles, the lengths, the face, the hands and the line are parameters. `VOCALS` holds authored values.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The four `distress-vocalize-*` cases of the kinds ask for a jaw that is half open at `voice` and closed at the end, `distress-vocalize-cupped` for both palms on the cheeks as long as the voice, and `distress-vocalize-speaking` for a jaw open on the line. The two `expression-vocalize-*` cases ask for the order and a standing end.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/everyday/tasks/AutoMovieMotionHumanExpression.ts#AutoMovieMotionHumanExpression.painClutch

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One guarding pose and one hand on the sore place: `Grip.handBack` at the lower back, `Grip.on` at the other named places and `Reach.arm` with touch at a place of the author's own.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The hand, the guard, the lengths and the turn of the hand on the back are parameters. A named place follows from the site and the hand: the sternum, or the temple or the neck of the same side. Any other place is a frame target with the part of the hand that lies on it.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The four `expression-pain-clutch-*` cases ask for `grip` before `release`, a standing end, and the hand on its place in between: the palm on the breastbone, the temple or the side of the neck, and the back of the hand on the lower back. `distress-pain-clutch-jaw` states a place of its own and asks for the palm on the cheek and for a free hand that stays. The test beside the file asks for the grip each named site declares.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/everyday/tasks/AutoMovieMotionHumanExpression.ts#AutoMovieMotionHumanExpression.selfAction

## @evidence .agents/skills/contracts/templates.md#primitive-composition

A roll is three poses to an orbit, each passing into the next. A pump is a pose to each pulse with a fist from `Hand.shape`, and a stretch or a victory is one held pose with both hands shaped.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Every orbit and pulse states its angles and seconds. The template names the instants and gives a victory fists and a stretch flat hands.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The cases `self-neck-roll` and `self-shoulder-roll` ask for two circles and joints back where they were, `self-stretch` for both palms over the head with the fingers up, `self-victory` for both fists over the head and outside the shoulders, and the case of the pump for a fist that goes up as often as asked.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/everyday/tasks/AutoMovieMotionHumanExpression.ts#AutoMovieMotionHumanExpression.sigh

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One pose for the breath in, one for the breath out and a face on the second.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The four lengths, the lift, the slump and the face are parameters. The chest and the shoulders share one number, which the parameters say. `SIGHS` holds authored values.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The four `distress-sigh-*` cases ask for a jaw that the act leaves alone on the breath in, for shoulders at least 2 mm higher at `apex` and lower than at first at `recover`, and for one channel of the mood at `exhale`.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/everyday/tasks/AutoMovieMotionHumanExpression.ts#AutoMovieMotionHumanExpression.gasp

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One held pose of the chest, the shoulders and the head, a face and an optional hand.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The lengths, the lift, the recoil, the face and the hand are parameters. `GASPS` holds authored values.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The three cases of the causes ask for wide eyes, an open jaw and raised shoulders at `frozen`, and `distress-gasp-covered` for the jaw and the palm on the mouth.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/everyday/tasks/AutoMovieMotionHumanExpression.ts#AutoMovieMotionHumanExpression.yawn

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One held pose of the chest and the head, a face and an optional hand over the mouth.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The three lengths, the lift, the tip, the face and the hand are parameters. `YAWN` holds authored values.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `distress-yawn` asks for a jaw wide open at `wide` and closed at the end, and for the palm on the mouth at `wide`.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/everyday/tasks/AutoMovieMotionHumanExpression.ts#AutoMovieMotionHumanExpression.morningStretchAndYawn

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One held pose, both hands flat by `Hand.shape` and an optional face that peaks with the arms.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The posture, the lengths and the face are parameters. `MORNING_STRETCH` holds authored values.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `distress-morning-stretch` asks for a jaw wide open and both wrists above the crown at `top`.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/everyday/tasks/AutoMovieMotionHumanExpression.ts#AutoMovieMotionHumanExpression.cough

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One pose of the chest and the head for each burst, a face over all of them and an optional hand before the mouth.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The count, the lengths, the jolt, the face and the hand are parameters. `COUGHS` holds authored values.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The cases `distress-cough-mild`, `-dry` and `-fit` ask for squeezed eyes and the palm on the mouth at the first burst, and for a head that jolts forward once on each burst.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/everyday/tasks/AutoMovieMotionHumanExpression.ts#AutoMovieMotionHumanExpression.clearThroat

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The parts of `cough` under its own name.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

All measures are parameters. `COUGHS.throat` holds authored values for it.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `distress-clear-throat` asks for pressed lips at the second burst and for a head that jolts forward once on each.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/everyday/tasks/AutoMovieMotionHumanExpression.ts#AutoMovieMotionHumanExpression.sneeze

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Two poses for each sneeze, back and forward, one keyed face through all of them and an optional hand before the mouth.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The count, the lengths, both postures and both faces are parameters. `SNEEZE` holds authored values.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `distress-sneeze` asks for open eyes at the start and shut ones after the burst, for a head that goes back at least 3 cm and then at least 3 cm past where it was, and for the palm on the mouth. `distress-sneeze-double` asks for shut eyes after the second.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/everyday/tasks/AutoMovieMotionHumanExpression.ts#AutoMovieMotionHumanExpression.hiccup

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One pose of the chest, the head and the shoulders, a keyed face with its blink and an optional hand before the mouth.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The three lengths, the lift, both faces and the hand are parameters. `HICCUP` holds authored values.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `distress-hiccup` asks for a parted jaw at `snap`, shut eyes at `settle` and a jolt of at most 0.12 seconds.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/everyday/tasks/AutoMovieMotionHumanExpression.ts#AutoMovieMotionHumanExpression.painAndDistressStates

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One guarding pose, one pose for each heave of a fit, a face and one or two hands by `Reach.arm`, each with touch on its own side of the place.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The guard, the face, the heaves and the lengths are parameters. The state `hurt` takes any hands on any places of the author's own. In the named states the places follow from the state: the flanks of the stomach, the sides of the neck, the skin on either side of the hurt knee or ankle, the mouth, or both knees. All of them are named places of any body. `DISTRESS` holds authored values.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The six cases of the states ask for one channel of the face at `grip` and for the hands on their places from there to `release`: the palms on spleen and liver, on the sides of the neck, within 13 cm of the hurt joint on either side of it, on the mouth, or on both knees. The coughing and the retching one count the jolts of the head. The ankle is also played by a short woman and a tall man. `distress-hurt-shoulder` and `distress-hurt-throbbing-head` state places of their own: a palm on the far shoulder, and the back of a hand on the forehead over three throbs, with a free hand that stays.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false
