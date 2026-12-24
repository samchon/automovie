# src/templates/everyday/household/AutoMovieMotionHumanDining.ts#AutoMovieMotionHumanDining.sipHotDrinkAndBlow

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One held prop is taken, brought through four stops and set down by the grip, custody and reach primitives behind `handledBeat`. The other palm is an arm reach on the cup, the breath a facial expression, the swallow the gulp of `FaceAct.oralHabit`, and the trunk, head and eyes come from the pose, trunk and gaze primitives.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Every place of the rim is a frame at the mouth moved by the author's metres, with the attitude the cup already has. The tilt is the author's angle about the rim, positive to the side of the lip. No reach, clearance or time is worked out, and the cup's own body and the lips are left to the compiler.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `dining-sip-hot-drink` checks the order of the stops, the distance of the rim from the mouth while it cools and at the lips, the pucker that is on before the drink and gone at the lips, an upright mug until it is at the lips, the tilt, the mug's return to where it stood and the hand that lets go. `dining-sip-cradled` checks that the left hand is on the mug from the breath to the pause after the sip. The swallow is not judged by a case.

Unproven: the cases are written, not run, and no case judges the swallow. Repair: judge a channel of the gulp and run the cases when the engine is finished.

- satisfied: false

# src/templates/everyday/household/AutoMovieMotionHumanDining.ts#AutoMovieMotionHumanDining.eatAndChewBite

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The food is a held prop at three stops of `handledBeat`, the open mouth and every chew are one facial expression each, and the napkin is a second held prop drawn between two places by the reach primitive's strokes. The rest of the body comes from the pose, trunk and gaze primitives.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The places, the count of the chews and the seconds of the jaw are the author's. The template only names the instants of the chews and gives them the author's lengths. `BITE` holds weights that are called authored choices. The food that stays whole is tagged `@todo` in the source.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `dining-eat-and-chew` checks the order of all instants, a mouth that is open as the food comes and as it is in it, food that is at the mouth and then well below it, a jaw that is open in the middle of each of three chews and at rest between them, a napkin at the mouth at both ends of the strokes and its return to where it lay. That the food stays whole is a limit of the act and is not judged.

Unproven: the case is written, not run. Repair: run it when the engine is finished.

- satisfied: false
