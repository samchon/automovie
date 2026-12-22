# src/templates/everyday/tasks/AutoMovieMotionHumanExpression.ts#AutoMovieMotionHumanExpression.laugh

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One pose of the jaw, the shoulders and the chest for each pulse, a face over all of them, an optional hand by `Reach.face` and an optional spoken line.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Each pulse states its seconds, its peak and its angles, and the face, the hand and the line are parameters. `LAUGHS` holds authored values.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The six `distress-laugh-*` cases of the styles ask for a smile at the first note that is gone at the end, `distress-laugh-covered` for the smile behind a hand, and `distress-laugh-speaking` for a jaw open on the line. `expression-laugh` asks for the order and a standing end. The pulses of the chest and the hand on the mouth are not asked.

# src/templates/everyday/tasks/AutoMovieMotionHumanExpression.ts#AutoMovieMotionHumanExpression.cry

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The pulses of `laugh` without the jaw, a face, and up to two hands on the cheeks by `Reach.face`. A hand with a tissue wipes with it.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The pulses, the face, the line and what the hands do are parameters. A hand goes to the cheek of its own side. `CRIES` holds authored values.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The cases `distress-cry-sniffle`, `-quiet`, `-sob` and `-breakdown` each ask for one channel of their face at the first sob, and `distress-cry-speaking` for a jaw open on the line. `expression-cry` asks for the order and a standing end. The hands on the cheeks are not asked, and wiping with a tissue is not played.

# src/templates/everyday/tasks/AutoMovieMotionHumanExpression.ts#AutoMovieMotionHumanExpression.vocalize

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One held pose of the jaw and the head, a face, up to two hands cupped at the cheeks and an optional spoken line.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The angles, the lengths, the face, the hands and the line are parameters. `VOCALS` holds authored values.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The four `distress-vocalize-*` cases of the kinds ask for a jaw that is half open at `voice` and closed at the end, and `distress-vocalize-speaking` for a jaw open on the line. The two `expression-vocalize-*` cases ask for the order and a standing end. The cupped hands are not asked.

# src/templates/everyday/tasks/AutoMovieMotionHumanExpression.ts#AutoMovieMotionHumanExpression.painClutch

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One guarding pose and one hand on the sore place: `Grip.handBack` at the lower back and `Grip.on` elsewhere.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The hand, the guard, the lengths and the turn of the hand on the back are parameters. The place follows from the site and the hand: the sternum, or the temple or the neck of the same side.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The four `expression-pain-clutch-*` cases ask for `grip` before `release` and a standing end. The test beside the file asks for the grip each site declares. That the hand lies on the place is not asked.

# src/templates/everyday/tasks/AutoMovieMotionHumanExpression.ts#AutoMovieMotionHumanExpression.selfAction

## @evidence .agents/skills/contracts/templates.md#primitive-composition

A roll is three poses to an orbit, each passing into the next. A pump is a pose to each pulse with a fist from `Hand.shape`, and a stretch or a victory is one held pose with both hands shaped.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Every orbit and pulse states its angles and seconds. The template names the instants and gives a victory fists and a stretch flat hands.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

No feature case plays it. The capture cases of `selfCases.ts` count the orbits and the pumps, ask for joints back within 1 degree after a roll, and for hands above the head or outside the shoulder in the raised ones. They refuse until their stages are supplied.

# src/templates/everyday/tasks/AutoMovieMotionHumanExpression.ts#AutoMovieMotionHumanExpression.sigh

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One pose for the breath in, one for the breath out and a face on the second.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The four lengths, the lift, the slump and the face are parameters. The chest and the shoulders share one number, which the parameters say. `SIGHS` holds authored values.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The four `distress-sigh-*` cases ask for a jaw that the act leaves alone on the breath in and for one channel of the mood at `exhale`. The rise and the fall of the chest are not asked.

# src/templates/everyday/tasks/AutoMovieMotionHumanExpression.ts#AutoMovieMotionHumanExpression.gasp

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One held pose of the chest, the shoulders and the head, a face and an optional hand.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The lengths, the lift, the recoil, the face and the hand are parameters. `GASPS` holds authored values.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The three cases of the causes ask for wide eyes and an open jaw at `frozen`, and `distress-gasp-covered` for the jaw behind a hand. The hand on the mouth is not asked.

# src/templates/everyday/tasks/AutoMovieMotionHumanExpression.ts#AutoMovieMotionHumanExpression.yawn

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One held pose of the chest and the head, a face and an optional hand over the mouth.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The three lengths, the lift, the tip, the face and the hand are parameters. `YAWN` holds authored values.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `distress-yawn` asks for a jaw wide open at `wide` and closed at the end. The hand and the head are not asked.

# src/templates/everyday/tasks/AutoMovieMotionHumanExpression.ts#AutoMovieMotionHumanExpression.morningStretchAndYawn

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One held pose, both hands flat by `Hand.shape` and an optional face that peaks with the arms.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The posture, the lengths and the face are parameters. `MORNING_STRETCH` holds authored values.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `distress-morning-stretch` asks for a jaw wide open at `top`. That the arms are overhead then is not asked.

# src/templates/everyday/tasks/AutoMovieMotionHumanExpression.ts#AutoMovieMotionHumanExpression.cough

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One pose of the chest and the head for each burst, a face over all of them and an optional hand before the mouth.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The count, the lengths, the jolt, the face and the hand are parameters. `COUGHS` holds authored values.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The cases `distress-cough-mild`, `-dry` and `-fit` ask for squeezed eyes at the first burst. The number of bursts and the hand are not asked.

# src/templates/everyday/tasks/AutoMovieMotionHumanExpression.ts#AutoMovieMotionHumanExpression.clearThroat

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The parts of `cough` under its own name.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

All measures are parameters. `COUGHS.throat` holds authored values for it.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `distress-clear-throat` asks for pressed lips at the second burst.

# src/templates/everyday/tasks/AutoMovieMotionHumanExpression.ts#AutoMovieMotionHumanExpression.sneeze

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Two poses for each sneeze, back and forward, one keyed face through all of them and an optional hand before the mouth.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The count, the lengths, both postures and both faces are parameters. `SNEEZE` holds authored values.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `distress-sneeze` asks for open eyes at the start and shut ones after the burst, and `distress-sneeze-double` for shut eyes after the second. The way of the head is not asked.

# src/templates/everyday/tasks/AutoMovieMotionHumanExpression.ts#AutoMovieMotionHumanExpression.hiccup

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One pose of the chest, the head and the shoulders, a keyed face with its blink and an optional hand before the mouth.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The three lengths, the lift, both faces and the hand are parameters. `HICCUP` holds authored values.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `distress-hiccup` asks for a parted jaw at `snap`, shut eyes at `settle` and a jolt of at most 0.12 seconds.

# src/templates/everyday/tasks/AutoMovieMotionHumanExpression.ts#AutoMovieMotionHumanExpression.painAndDistressStates

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One guarding pose, one pose for each heave of a fit, a face and one or two hands by `Reach.face`.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The guard, the face, the heaves and the lengths are parameters. The places of the hands follow from the state: the abdomen, the throat, the hurt knee or shin, the mouth, or both knees. `DISTRESS` holds authored values.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The six cases of the states ask for one channel of the face and for a contact of the right hand at `grip`. Which place the hand touches is not asked, nor the left hand, nor the heaves.
