# src/templates/expression/expressive/AutoMovieMotionHumanFacial.ts#AutoMovieMotionHumanFacial.show

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The parts of `joy` for a face of any name, alike on both sides or led by one.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The name, the weights, the intensity, the lengths and every accompaniment are parameters. It adds nothing to them.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `facial-show` asks for every stated channel at its stated weight from `peak` to `leave`, for a mouth that stays shut, for the stated pitch of the head and for a face at rest at the end. `facial-show-sided` asks for half of a one-sided face on the leading side and for the other side left alone. Unproven: they are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/expression/expressive/AutoMovieMotionHumanFacial.ts#AutoMovieMotionHumanFacial.joy

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One face envelope, a second one for the channels that follow, and the stated accompaniment: a pose of the head, the chest and the shoulders, nods, looks, blinks, a puff and a hand. Every beat of this file with a hold is made of these parts.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The weights, the intensity, the lengths and every accompaniment are parameters, and an omitted one is absent. A hold with something in its middle is cut into two halves around it, which the description of the accompaniment says. `JOY` holds authored values.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The cases `facial-joy-genuine`, `-polite`, `-grin` and `-warm` ask for every declared channel at its share of the face at `peak` and `leave`, for no squeezed lids in the polite one, for cheeks that start and end after the lip corners, and for a mouth at rest at the end. Unproven: they are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/expression/expressive/AutoMovieMotionHumanFacial.ts#AutoMovieMotionHumanFacial.smirk

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The parts of `joy`, with a recipe that writes a leading and a following side.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The side, the weights of each side and the lengths are parameters. `SMIRK` holds authored values without a side.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The cases `facial-smirk-playful`, `-smug` and `-wry` ask for the declared weights of both sides at `peak` and `leave` and for a corner of the mouth that stays out of it on the other side. Unproven: they are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/expression/expressive/AutoMovieMotionHumanFacial.ts#AutoMovieMotionHumanFacial.sadness

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The parts of `joy` under its own name. Two of its presets add a slow blink.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

All measures are parameters. `SADNESS` holds authored values.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `facial-sadness-melancholy` asks for raised inner brows, a falling mouth, a head that hangs by the stated degrees and is up again, and a brow at rest at the end. `facial-sadness-dejected` and `-grief` ask for the lowered eyes or the brows, for lids shut in the blink and for the hanging head, the first also for the bent chest. Unproven: they are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/expression/expressive/AutoMovieMotionHumanFacial.ts#AutoMovieMotionHumanFacial.anger

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The parts of `joy` under its own name.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

All measures are parameters. `ANGER` holds authored values.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `facial-anger-simmering` asks for pressed lips and a jaw left alone, `-fierce` for lowered brows and wide nostrils, and `-snarl` for a raised upper lip and an open jaw, each at `peak`. Unproven: they are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/expression/expressive/AutoMovieMotionHumanFacial.ts#AutoMovieMotionHumanFacial.glare

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The parts of `joy` with a look of the eyes alone at a stated target.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The target must be given, and the type asks for it. Everything else is a parameter, and `GLARE` holds authored values.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `facial-glare` asks for the declared weights of the stern face, for both eyes within half a degree of the target from `peak` to `leave`, and for lids that no blink moves. Unproven: it is written, not run. Repair: run it when the engine is finished.

- satisfied: false

# src/templates/expression/expressive/AutoMovieMotionHumanFacial.ts#AutoMovieMotionHumanFacial.fear

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The parts of `joy` under its own name.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

All measures are parameters. `FEAR` holds authored values.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `facial-fear-uneasy` asks for wide eyes, `-frightened` for wide eyes and stretched lips, and `-terror` for an open jaw and for eyes at rest at the end. The last two ask for a head drawn back level on its neck, a filled chest and raised shoulders by the stated degrees. Unproven: they are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/expression/expressive/AutoMovieMotionHumanFacial.ts#AutoMovieMotionHumanFacial.surprise

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The parts of `joy` under its own name.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

All measures are parameters. `SURPRISE` holds authored values with short holds.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `facial-surprise-mild` asks for raised brows, `-startled` for an open jaw without stretched lips that comes in at most 0.15 seconds, and `-stunned` for wide eyes. Unproven: they are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/expression/expressive/AutoMovieMotionHumanFacial.ts#AutoMovieMotionHumanFacial.disgust

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The parts of `joy` under its own name. A turn of the head away is a part the author adds.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

All measures are parameters. `DISGUST` and `DISGUST_RECOIL` hold authored values, the second without its side.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The cases `facial-disgust-distaste` and `facial-disgust` ask for a wrinkled nose at `peak`, and `facial-disgust-revulsion` for the tongue. The second asks for a face turned to the stated side. Unproven: they are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/expression/expressive/AutoMovieMotionHumanFacial.ts#AutoMovieMotionHumanFacial.contempt

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The parts of `smirk` under its own name.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The side and all measures are parameters. `CONTEMPT` holds authored values.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `facial-contempt` asks for the corner of the leading side at `peak` and for the other one left alone. Unproven: it is written, not run. Repair: run it when the engine is finished.

- satisfied: false

# src/templates/expression/expressive/AutoMovieMotionHumanFacial.ts#AutoMovieMotionHumanFacial.confusion

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The parts of `smirk` under its own name. A tilt of the head is a part the author adds.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The side and all measures are parameters. `CONFUSION` and `CONFUSION_TILT` hold authored values.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `facial-confusion` asks for a lowered brow on the leading side and a raised one on the other at `peak`, and for a head that lies over to the stated side. Unproven: it is written, not run. Repair: run it when the engine is finished.

- satisfied: false

# src/templates/expression/expressive/AutoMovieMotionHumanFacial.ts#AutoMovieMotionHumanFacial.concentration

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The parts of `joy` under its own name, with a look at the work where a target is given.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

All measures are parameters. `CONCENTRATION` holds authored values.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `facial-concentration-calm` asks for a lowered brow at `peak` and still at `leave`, `-intense` for narrowed eyes and for both eyes on the target throughout the hold, and `-strained` for the tip of the tongue. Unproven: they are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/expression/expressive/AutoMovieMotionHumanFacial.ts#AutoMovieMotionHumanFacial.skepticism

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The parts of `smirk` under its own name.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The side and all measures are parameters. `SKEPTICISM` holds authored values.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `facial-skepticism` asks at `peak` for one brow up and the other down, and for no raise on the lowered side. Unproven: it is written, not run. Repair: run it when the engine is finished.

- satisfied: false

# src/templates/expression/expressive/AutoMovieMotionHumanFacial.ts#AutoMovieMotionHumanFacial.awe

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The parts of `joy` under its own name.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

All measures are parameters. `AWE` holds authored values with a slow rise.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `facial-awe` asks for wide eyes at `peak`, for a rise of at least 0.6 seconds, for a chin lifted by the stated degrees and for both eyes on the target throughout the hold. Unproven: it is written, not run. Repair: run it when the engine is finished.

- satisfied: false

# src/templates/expression/expressive/AutoMovieMotionHumanFacial.ts#AutoMovieMotionHumanFacial.painWince

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The parts of `joy` under its own name.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

All measures are parameters. `PAIN_WINCE` and `WINCE_TURN` hold authored values.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `facial-pain-wince-sharp` asks for shut lids, a wrinkled nose and a face turned away to the stated side, `-ache` for a falling mouth until `leave`, and `-grit` for pressed lips and a jaw left alone. Unproven: they are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/expression/expressive/AutoMovieMotionHumanFacial.ts#AutoMovieMotionHumanFacial.exhaustion

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The parts of `joy` under its own name, with a slow blink in the preset and nods where they are stated.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

All measures are parameters. `EXHAUSTION` and `MICRO_NOD` hold authored values.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `facial-exhaustion` asks for drooping lids at `peak`, for shut ones in the blink and for the stated number of nods at their stated depth, with the head up between them. `facial-exhaustion-breathing` asks for the droop over a heavy breath. Unproven: they are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/expression/expressive/AutoMovieMotionHumanFacial.ts#AutoMovieMotionHumanFacial.boredom

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The parts of `smirk` under its own name, with a slow blink in the preset and a puff of the cheeks where it is stated.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The side and all measures are parameters. `BOREDOM` and `PUFF` hold authored values.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `facial-boredom` asks for a drooping lid and eyes aside at `peak`. `facial-boredom-puff` asks for full cheeks from `puffed` to `burst` and empty ones before and after, and for a chest that fills with them and sinks back. Unproven: they are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/expression/expressive/AutoMovieMotionHumanFacial.ts#AutoMovieMotionHumanFacial.embarrassment

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The parts of `smirk` under its own name, with the smile as the part that follows and two blinks in the preset.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The side and all measures are parameters. `EMBARRASSMENT`, `EMBARRASSMENT_TURN` and `GESTURES` hold authored values. A hand that rubs goes a quarter of its own breadth to either side of the place, which the contact `rub` says, and the compiler finds the skin there.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `facial-embarrassment` asks for eyes down and aside at `peak`, for shut lids in the second blink, for pressed lips and a smile that come after the look and for a bowed head turned to the stated side. `facial-embarrassment-nape` asks for a palm on the skin of the nape that goes there and back as often as stated. Unproven: they are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/expression/expressive/AutoMovieMotionHumanFacial.ts#AutoMovieMotionHumanFacial.squint

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The parts of `joy` under its own name.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

All measures are parameters. `REACTIONS.squint` holds authored values.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `facial-squint` asks for narrowed eyes at `peak`. Unproven: it is written, not run. Repair: run it when the engine is finished.

- satisfied: false

# src/templates/expression/expressive/AutoMovieMotionHumanFacial.ts#AutoMovieMotionHumanFacial.wideEyed

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The parts of `joy` under its own name.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

All measures are parameters. `REACTIONS.wideEyed` holds authored values.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `facial-wide-eyed` asks for wide eyes at `peak`. Unproven: it is written, not run. Repair: run it when the engine is finished.

- satisfied: false

# src/templates/expression/expressive/AutoMovieMotionHumanFacial.ts#AutoMovieMotionHumanFacial.nostrilFlare

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The parts of `joy` under its own name, with a chest that fills in the preset.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

All measures are parameters. `REACTIONS.nostrilFlare` holds authored values.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `facial-nostril-flare` asks for wide nostrils at `peak` and for a chest that fills by the stated degrees and sinks back. Unproven: it is written, not run. Repair: run it when the engine is finished.

- satisfied: false

# src/templates/expression/expressive/AutoMovieMotionHumanFacial.ts#AutoMovieMotionHumanFacial.pout

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The parts of `joy` under its own name.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

All measures are parameters. `PLAYFUL_BEATS.pout` holds authored values.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `facial-pout` asks for puckered lips at `peak` and lips at rest at the end. Unproven: it is written, not run. Repair: run it when the engine is finished.

- satisfied: false

# src/templates/expression/expressive/AutoMovieMotionHumanFacial.ts#AutoMovieMotionHumanFacial.tongueOut

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The parts of `joy` under its own name.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

All measures are parameters. `PLAYFUL_BEATS.tongueOut` holds authored values.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `facial-tongue-out` asks for the tongue out at `peak` and in at the end. Unproven: it is written, not run. Repair: run it when the engine is finished.

- satisfied: false

# src/templates/expression/expressive/AutoMovieMotionHumanFacial.ts#AutoMovieMotionHumanFacial.relief

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Three face envelopes, for the tension, the breath out and the smile, one pose of the chest and the shoulders for the breath, and an optional hand.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The three faces, the fill of the chest, the lengths and the hand are parameters. The closing of the eyes takes the stated seconds out of the breath. `RELIEF` holds authored values.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `facial-relief` asks for a chest and shoulders that rise by the stated degrees until `exhale` and are down at `peak`, for the declared face of the tension at `exhale`, for that of the breath, with shut lids and a parted jaw, from `out` to `peak`, and for the declared smile with open eyes and a jaw at rest then. `facial-relief-hand` asks for a palm on the breastbone during the smile. Unproven: they are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/expression/expressive/AutoMovieMotionHumanFacial.ts#AutoMovieMotionHumanFacial.tearfulTremble

## @evidence .agents/skills/contracts/templates.md#primitive-composition

A face of grief, one keyed quiver through the stated tremors, a train of blinks and a swallow of `FaceAct.oralHabit`.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Each tremor states its seconds and its share, and the blinks and the swallow are parameters that may be absent. `TEARFUL_TREMBLE` holds authored values.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `facial-tearful-tremble` asks for the grief at its declared weights from the first tremor to `leave`, for the chin and the lower lip at the stated share of each uneven tremor, for shut lids in the second blink, a tense neck in the swallow and a brow at rest at the end. Unproven: it is written, not run. Repair: run it when the engine is finished.

- satisfied: false

# src/templates/expression/expressive/AutoMovieMotionHumanFacial.ts#AutoMovieMotionHumanFacial.eyeRoll

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One keyed face through four stations, a side, the top, the other side and home, and a tilt of the head.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The direction, both shapes, the seconds of a station, the intensity and the tilt are parameters. The first side follows from the direction. `EYE_ROLL` holds authored values.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `facial-eye-roll` asks for eyes left, up, right and at rest at the four stations, and for a head that leans to the side the eyes come from and is upright again at the end. Unproven: it is written, not run. Repair: run it when the engine is finished.

- satisfied: false

# src/templates/expression/expressive/AutoMovieMotionHumanFacial.ts#AutoMovieMotionHumanFacial.gulp

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The swallow of `FaceAct.oralHabit` with an optional dart of the eyes.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The seconds of a key, the intensity and the dart are parameters. `GULP` and `GULP_DART` hold authored values.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `facial-gulp` asks for a tense neck, eyes aside and a head dipped by its stated share in the middle of the swallow, and for a neck and a head at rest at the end. Unproven: it is written, not run. Repair: run it when the engine is finished.

- satisfied: false
