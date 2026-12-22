# src/templates/performance/play/AutoMovieMotionHumanShowcase.ts#AutoMovieMotionHumanShowcase.modelShowcasePose

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The four parts of `AutoMovieMotionHumanPortrait` set the weight, the turn, the face and the hanging arms over an entered stance, and `stancePlay` places the one hand with its phrase and holds the pose.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The lens, the side, the turn, the weight, the tilt of the shoulders, the hand and the seconds are parameters; `MODEL_SHOWCASE_POSE`, `HANDS` and `FACES` are exported tables of authored choices. Nothing is worked out but a sign for the side.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The cases `showcase-model-editorial` and `showcase-model-lapel` ask for a head on the lens, for the nearer shoulder, for the hand on the hip or above the waist and for feet that stay. The test beside the file asks for the bearing leg and for the arm that is let out. A coat has no case.

# src/templates/performance/play/AutoMovieMotionHumanShowcase.ts#AutoMovieMotionHumanShowcase.turnaroundShowcase

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `Base.support` states two footfalls for each quarter and the facing of the body between them, two `Look.at` keep the lens at the front, and `FaceAct.express` smiles at the end.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The seconds, the way round, the arms and the clearance of the feet are parameters. The template counts quarters of a whole turn and halves the seconds of each. Where a foot stands is a share of the hips' width about the spot.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `showcase-turnaround` asks where the chest points at each of three stops, for the head on the lens and a smile at the fourth, and for feet back where they were. The test beside the file asks from when to when each foot is down. The arms are not asked.

# src/templates/performance/play/AutoMovieMotionHumanShowcase.ts#AutoMovieMotionHumanShowcase.portraitSelfiePose

## @evidence .agents/skills/contracts/templates.md#primitive-composition

A `Trunk.lean` brings the body to the lens, `Reach.arm` holds the phone or the stick, the portrait's face turns to the lens with a tilt, and `stancePlay` shows the free hand.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The camera, the lean, the tilt, the hand, the waves and the seconds are parameters, and `PORTRAIT_SELFIE_POSE` holds two authored poses. A place for the phone or the stick replaces the usual one of `phoneAt` or `stickAt`.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The cases `showcase-selfie-stand` and `showcase-selfie-phone` ask for a head on the lens, for a sign beside the cheek, for the shut eye and for the grip on the phone at arm's length. The test beside the file asks for the attitude of the phone and the grip of a stick. A stick has no case.

# src/templates/performance/play/AutoMovieMotionHumanShowcase.ts#AutoMovieMotionHumanShowcase.phoneAt

## @evidence .agents/skills/contracts/templates.md#primitive-composition

It returns one place in the performer's own measures for the reach of `portraitSelfiePose` to hold a screen at.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The shares of the arm, of the forearm and of the shoulders are authored choices, and a caller with another place gives its own frame instead.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `showcase-selfie-phone` asks that a phone held there is some way from the nose and in the line of the head. The test beside the file asks that the two hands have mirrored places.

# src/templates/performance/play/AutoMovieMotionHumanShowcase.ts#AutoMovieMotionHumanShowcase.stickAt

## @evidence .agents/skills/contracts/templates.md#primitive-composition

It returns the frame of a stick's grip before the shoulder, which the selfie's reach takes the held stick to.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The slope and the shares are authored numbers that a frame of the caller's replaces. No length of the stick enters.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The test beside the file asks for mirrored places of the two hands. No case holds a stick yet.
