# src/templates/expression/expressive/AutoMovieMotionHumanFacial.ts#AutoMovieMotionHumanFacial.joy

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One face envelope, a second one for the channels that follow, and the stated accompaniment: a pose of the head, the chest and the shoulders, nods, looks, blinks, a puff and a hand. Every beat of this file with a hold is made of these parts.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The weights, the intensity, the lengths and every accompaniment are parameters, and an omitted one is absent. A hold with something in its middle is cut into two halves around it, which the description of the accompaniment says. `JOY` holds authored values.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The cases `facial-joy-genuine`, `-polite`, `-grin` and `-warm` ask for a smile at `peak`, for squeezed lids only in the smile that reaches the eyes, and for a mouth at rest at the end. That the cheeks come after the lip corners is not asked.

# src/templates/expression/expressive/AutoMovieMotionHumanFacial.ts#AutoMovieMotionHumanFacial.smirk

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The parts of `joy`, with a recipe that writes a leading and a following side.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The side, the weights of each side and the lengths are parameters. `SMIRK` holds authored values without a side.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The cases `facial-smirk-playful`, `-smug` and `-wry` ask for the smile or the dimple on the leading side at `peak` and for the other side left alone.

# src/templates/expression/expressive/AutoMovieMotionHumanFacial.ts#AutoMovieMotionHumanFacial.sadness

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The parts of `joy` under its own name. Two of its presets add a slow blink.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

All measures are parameters. `SADNESS` holds authored values.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `facial-sadness-melancholy` asks for raised inner brows, a falling mouth and a brow at rest at the end. `facial-sadness-dejected` and `-grief` ask for the lowered eyes or the brows and for lids shut in the blink. The hanging head is not asked.

# src/templates/expression/expressive/AutoMovieMotionHumanFacial.ts#AutoMovieMotionHumanFacial.anger

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The parts of `joy` under its own name.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

All measures are parameters. `ANGER` holds authored values.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `facial-anger-simmering` asks for pressed lips and a jaw left alone, `-fierce` for lowered brows and wide nostrils, and `-snarl` for a raised upper lip and an open jaw, each at `peak`.

# src/templates/expression/expressive/AutoMovieMotionHumanFacial.ts#AutoMovieMotionHumanFacial.glare

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The parts of `joy` with a look of the eyes alone at a stated target.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The target must be given, and the type asks for it. Everything else is a parameter, and `GLARE` holds authored values.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `facial-glare` asks for a lowered brow, for the left eye within 2 degrees of the target from `peak` to `leave`, and for lids that no blink moves.

# src/templates/expression/expressive/AutoMovieMotionHumanFacial.ts#AutoMovieMotionHumanFacial.fear

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The parts of `joy` under its own name.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

All measures are parameters. `FEAR` holds authored values.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `facial-fear-uneasy` asks for wide eyes, `-frightened` for wide eyes and stretched lips, and `-terror` for an open jaw and for eyes at rest at the end. The drawn-back head and the breath are not asked.

# src/templates/expression/expressive/AutoMovieMotionHumanFacial.ts#AutoMovieMotionHumanFacial.surprise

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The parts of `joy` under its own name.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

All measures are parameters. `SURPRISE` holds authored values with short holds.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `facial-surprise-mild` asks for raised brows, `-startled` for an open jaw without stretched lips that comes in at most 0.15 seconds, and `-stunned` for wide eyes.

# src/templates/expression/expressive/AutoMovieMotionHumanFacial.ts#AutoMovieMotionHumanFacial.disgust

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The parts of `joy` under its own name. A turn of the head away is a part the author adds.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

All measures are parameters. `DISGUST` and `DISGUST_RECOIL` hold authored values, the second without its side.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The cases `facial-disgust-distaste` and `facial-disgust` ask for a wrinkled nose at `peak`, and `facial-disgust-revulsion` for the tongue. The turn of the head is played in the second and not asked.

# src/templates/expression/expressive/AutoMovieMotionHumanFacial.ts#AutoMovieMotionHumanFacial.contempt

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The parts of `smirk` under its own name.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The side and all measures are parameters. `CONTEMPT` holds authored values.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `facial-contempt` asks for the corner of the leading side at `peak` and for the other one left alone.

# src/templates/expression/expressive/AutoMovieMotionHumanFacial.ts#AutoMovieMotionHumanFacial.confusion

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The parts of `smirk` under its own name. A tilt of the head is a part the author adds.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The side and all measures are parameters. `CONFUSION` and `CONFUSION_TILT` hold authored values.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `facial-confusion` asks for a lowered brow on the leading side and a raised one on the other at `peak`. The tilt is played and not asked.

# src/templates/expression/expressive/AutoMovieMotionHumanFacial.ts#AutoMovieMotionHumanFacial.concentration

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The parts of `joy` under its own name, with a look at the work where a target is given.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

All measures are parameters. `CONCENTRATION` holds authored values.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `facial-concentration-calm` asks for a lowered brow at `peak` and still at `leave`, `-intense` for narrowed eyes, and `-strained` for the tip of the tongue. Whether the eyes stay on the target is not asked.

# src/templates/expression/expressive/AutoMovieMotionHumanFacial.ts#AutoMovieMotionHumanFacial.skepticism

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The parts of `smirk` under its own name.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The side and all measures are parameters. `SKEPTICISM` holds authored values.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `facial-skepticism` asks at `peak` for one brow up and the other down, and for no raise on the lowered side.

# src/templates/expression/expressive/AutoMovieMotionHumanFacial.ts#AutoMovieMotionHumanFacial.awe

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The parts of `joy` under its own name.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

All measures are parameters. `AWE` holds authored values with a slow rise.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `facial-awe` asks for wide eyes at `peak` and for a rise of at least 0.6 seconds. The lifted chin is not asked.

# src/templates/expression/expressive/AutoMovieMotionHumanFacial.ts#AutoMovieMotionHumanFacial.painWince

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The parts of `joy` under its own name.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

All measures are parameters. `PAIN_WINCE` and `WINCE_TURN` hold authored values.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `facial-pain-wince-sharp` asks for shut lids and a wrinkled nose, `-ache` for a falling mouth until `leave`, and `-grit` for pressed lips and a jaw left alone. The turn of the head away is not played.

# src/templates/expression/expressive/AutoMovieMotionHumanFacial.ts#AutoMovieMotionHumanFacial.exhaustion

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The parts of `joy` under its own name, with a slow blink in the preset and nods where they are stated.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

All measures are parameters. `EXHAUSTION` and `MICRO_NOD` hold authored values.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `facial-exhaustion` asks for drooping lids at `peak` and shut ones in the blink, and `facial-exhaustion-breathing` for the droop over a heavy breath. The nods are not counted.

# src/templates/expression/expressive/AutoMovieMotionHumanFacial.ts#AutoMovieMotionHumanFacial.boredom

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The parts of `smirk` under its own name, with a slow blink in the preset and a puff of the cheeks where it is stated.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The side and all measures are parameters. `BOREDOM` and `PUFF` hold authored values.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `facial-boredom` asks for a drooping lid and eyes aside at `peak`. The puff of the cheeks is not played by a feature case.

# src/templates/expression/expressive/AutoMovieMotionHumanFacial.ts#AutoMovieMotionHumanFacial.embarrassment

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The parts of `smirk` under its own name, with the smile as the part that follows and two blinks in the preset.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The side and all measures are parameters. `EMBARRASSMENT`, `EMBARRASSMENT_TURN` and `GESTURES` hold authored values.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `facial-embarrassment` asks for eyes down and aside at `peak` and for shut lids in the second blink. The held-back smile, the turn of the head and a hand on the nape are not asked.

# src/templates/expression/expressive/AutoMovieMotionHumanFacial.ts#AutoMovieMotionHumanFacial.squint

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The parts of `joy` under its own name.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

All measures are parameters. `REACTIONS.squint` holds authored values.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `facial-squint` asks for narrowed eyes at `peak`.

# src/templates/expression/expressive/AutoMovieMotionHumanFacial.ts#AutoMovieMotionHumanFacial.wideEyed

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The parts of `joy` under its own name.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

All measures are parameters. `REACTIONS.wideEyed` holds authored values.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `facial-wide-eyed` asks for wide eyes at `peak`.

# src/templates/expression/expressive/AutoMovieMotionHumanFacial.ts#AutoMovieMotionHumanFacial.nostrilFlare

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The parts of `joy` under its own name, with a chest that fills in the preset.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

All measures are parameters. `REACTIONS.nostrilFlare` holds authored values.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `facial-nostril-flare` asks for wide nostrils at `peak`. The breath is not asked.

# src/templates/expression/expressive/AutoMovieMotionHumanFacial.ts#AutoMovieMotionHumanFacial.pout

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The parts of `joy` under its own name.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

All measures are parameters. `PLAYFUL_BEATS.pout` holds authored values.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `facial-pout` asks for puckered lips at `peak` and lips at rest at the end.

# src/templates/expression/expressive/AutoMovieMotionHumanFacial.ts#AutoMovieMotionHumanFacial.tongueOut

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The parts of `joy` under its own name.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

All measures are parameters. `PLAYFUL_BEATS.tongueOut` holds authored values.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `facial-tongue-out` asks for the tongue out at `peak` and in at the end.

# src/templates/expression/expressive/AutoMovieMotionHumanFacial.ts#AutoMovieMotionHumanFacial.relief

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Three face envelopes, for the tension, the breath out and the smile, one pose of the chest and the shoulders for the breath, and an optional hand.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The three faces, the fill of the chest, the lengths and the hand are parameters. The closing of the eyes takes the stated seconds out of the breath. `RELIEF` holds authored values.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `facial-relief` asks for a parted jaw at `exhale` that is at rest at `leave` and for a smile then. The chest, the shoulders and the closed eyes are not asked.

# src/templates/expression/expressive/AutoMovieMotionHumanFacial.ts#AutoMovieMotionHumanFacial.tearfulTremble

## @evidence .agents/skills/contracts/templates.md#primitive-composition

A face of grief, one keyed quiver through the stated tremors, a train of blinks and a swallow of `FaceAct.oralHabit`.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Each tremor states its seconds and its share, and the blinks and the swallow are parameters that may be absent. `TEARFUL_TREMBLE` holds authored values.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `facial-tearful-tremble` asks for the brows at the first tremor, the chin at the second, shut lids in the second blink, a tense neck in the swallow and a brow at rest at the end. That uneven tremors read as trembling is not asked.

# src/templates/expression/expressive/AutoMovieMotionHumanFacial.ts#AutoMovieMotionHumanFacial.eyeRoll

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One keyed face through four stations, a side, the top, the other side and home, and a tilt of the head.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The direction, both shapes, the seconds of a station, the intensity and the tilt are parameters. The first side follows from the direction. `EYE_ROLL` holds authored values.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `facial-eye-roll` asks for eyes left, up, right and at rest at the four stations. The tilt is not asked.

# src/templates/expression/expressive/AutoMovieMotionHumanFacial.ts#AutoMovieMotionHumanFacial.gulp

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The swallow of `FaceAct.oralHabit` with an optional dart of the eyes.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The seconds of a key, the intensity and the dart are parameters. `GULP` and `GULP_DART` hold authored values.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `facial-gulp` asks for a tense neck and eyes aside in the middle of the swallow and for a neck at rest at the end. The dip of the head is not asked.
