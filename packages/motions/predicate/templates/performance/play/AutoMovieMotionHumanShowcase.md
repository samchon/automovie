# src/templates/performance/play/AutoMovieMotionHumanShowcase.ts#AutoMovieMotionHumanShowcase.modelShowcasePose

## @evidence .agents/skills/contracts/templates.md#primitive-composition

`stancePlay` sets the bearing foot back as a footfall of `Base`, puts the weight over it, places the one hand with its phrase and holds the pose. `Pose.add` bends the spine over that hip, and three parts of `AutoMovieMotionHumanPortrait` turn the chest, keep the face on the lens and let the hanging arms out.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The lens, the side, the step back, the turn, the share of the weight, the bend, the hand and the seconds are parameters. The hand is a named place of the exported table `HANDS` or the author's own with the author's fingers. `MODEL_SHOWCASE_POSE` and `FACES` are exported tables of authored choices. The function sets a sign for the side and nothing else.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`showcase-model-editorial` asks for a head on the lens, for the nearer shoulder, for the hand on the hip, for a left foot at least 12 cm behind the right one with the hips over it, and for feet that end where they began. `showcase-model-lapel` asks for a hand at the collar and for feet that stay. `showcase-model-jacket` asks for a jacket that turns with the chest and for the hand at its lapel. The tests beside the file ask for the steps, the bearing leg and the arm that is let out.

- satisfied: true

# src/templates/performance/play/AutoMovieMotionHumanShowcase.ts#AutoMovieMotionHumanShowcase.turnaroundShowcase

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `Base.support` states two footfalls for each stop and the facing of the body there. `Look.at` keeps the eyes on the lens before the turn and at the stops that ask for it, and `FaceAct.express` shows a face where the author gives one.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The way round, the angle of each stop, the seconds of a step, the pauses with their look and face, the arms and the clearance of the feet are parameters. The preset `allSides` has four stops of a whole turn as authored choices. The function orders the steps and names their instants. A foot stands beside the middle of the spot at half the hips' width.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`showcase-turnaround` asks where the chest points at each of three stops, for the head on the lens and a smile at the fourth, for arms that are out from the first step to the last and hang at the end, and for feet back where they were. `showcase-turn-away` asks for a turn the other way that passes its first stop, ends past the side and shows no smile. The tests beside the file ask from when to when each foot is down for both.

- satisfied: true

# src/templates/performance/play/AutoMovieMotionHumanShowcase.ts#AutoMovieMotionHumanShowcase.portraitSelfiePose

## @evidence .agents/skills/contracts/templates.md#primitive-composition

A `Trunk.lean` brings the body to the lens, `Reach.arm` holds the phone or the stick at the author's place, the portrait's face turns to the lens with a tilt, and `stancePlay` shows the free hand.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The camera and where it is held, the lean, the tilt, the hand, the waves and the seconds are parameters, and `PORTRAIT_SELFIE_POSE` holds two authored poses. The trunk stands upright when no lean is given.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`showcase-selfie-stand` and `showcase-selfie-phone` ask for a head on the lens, for a sign beside the cheek, for the shut eye, for the grip on the phone, for its front toward the face and for a hand that waves three times. `showcase-selfie-stick` asks for the grip on the stick, for a phone at least 80 cm from the nose, ahead of the hand and above it, and for its front toward the performer. The tests beside the file ask for the attitude of the phone, an upright trunk and the author's own hand.

- satisfied: true

# src/templates/performance/play/AutoMovieMotionHumanShowcase.ts#AutoMovieMotionHumanShowcase.phoneAt

## @evidence .agents/skills/contracts/templates.md#primitive-composition

It returns the place on the line of `stickAt`, aimed at the bridge of the nose, for the reach of `portraitSelfiePose` to hold a screen at. How large the face is in the picture is not declared: the member `share` of `IArmLine` in the source states the length of the arm in its place and carries the tag. A distance at which a named part of a body fills a stated share of a lens's picture replaces it.

- satisfied: false

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The way of the line and the share of the arm are parameters, and `ARM_LINE` holds two authored lines. The function mirrors the way for the right hand.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`showcase-selfie-phone` asks that a phone held there is at least 30 cm from the nose, in the line of the head and with its front toward the face. The tests beside the file ask for the target of its front and for mirrored lines of the two hands.

- satisfied: true

# src/templates/performance/play/AutoMovieMotionHumanShowcase.ts#AutoMovieMotionHumanShowcase.stickAt

## @evidence .agents/skills/contracts/templates.md#primitive-composition

It returns the frame of a stick's grip on a straight line from the shoulder, which the selfie's reach takes the held stick to. How large the face is in the picture is not declared: the member `share` of `IArmLine` in the source states the length of the arm in its place and carries the tag. A distance at which a named part of a body fills a stated share of a lens's picture replaces it.

- satisfied: false

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The way of the line and the share of the arm are parameters, and `ARM_LINE` holds two authored lines. The function mirrors the way for the right hand. How far the stick is drawn out is a travel of the prop in the scene.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`showcase-selfie-stick` asks for a stick held there whose phone is ahead of the hand by 40 cm and above it by 15 cm. The test beside the file asks for mirrored lines of the two hands with one share.

- satisfied: true
