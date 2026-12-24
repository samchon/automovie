# src/templates/expression/expressive/AutoMovieMotionHumanGestureRestless.ts#AutoMovieMotionHumanGestureRestless.snapFingers

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Every snap is a pressed beat and a struck beat at one place in the air, which the author may change. The digits change from a contact of the middle pad on the thumb to a folded middle finger, and a `Pose.add` flicks the wrist within the strike.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Press, strike and reload last as the author says. The beats are numbered by the authored count and each flick is hung on their names. The speed of the finger follows from the strike's seconds in the compiler.

Broken: `STRUCK` folds the middle finger by three angles that stand for its blow on the ball of the thumb. On another hand it stops short of the palm or goes into it. Repair: let the finger close until it meets its own hand once the compiler plays such a contact.

- satisfied: false

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The three `gesture-snap-*` cases ask, for every snap, that the middle pad meets the thumb pad while pressing, that the tips are 0.35 breadths of the hand or more apart and every finger bent as declared at the strike, and that the strike lasts as stated. The first flick must have the stated degrees. The call for attention is snapped at a place of the author's own and has to stand over the shoulder. Unproven: they are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/expression/expressive/AutoMovieMotionHumanGestureRestless.ts#AutoMovieMotionHumanGestureRestless.drumFingers

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One hand beat rests four fingertips on a surface by contacts. Four repeated `Pose.add` operations then lift the fingers, each in a window that opens and closes one stagger after the last one's.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The rolls last a `paced` length, and what remains of it after three staggers is a nested `split` the compiler subtracts. Where each finger lies is a share of the hand's breadth on the author's surface frame, read from the body.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `gesture-drum-fingers` drums on the seated performer's thigh. It asks for the order of the eight instants, three staggers from the little finger to the index, the stated lift of both at their first rolls, a little finger near the thigh and the index on its left. Unproven: it is written, not run. Repair: run it when the engine is finished.

- satisfied: false

# src/templates/expression/expressive/AutoMovieMotionHumanGestureRestless.ts#AutoMovieMotionHumanGestureRestless.tapFoot

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Standing, a footwork base moves the weight over the other foot and `Foot.plant` turns the tapping one about its heel at every beat. Seated, `Foot.bounce` lifts the heel over the ball. The face follows the same instants.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

A tap goes up for half of the authored cycle and down for the other half, stated as a `part` of it. The weight's share and the lift are the author's. Which leg can be freed is judged by the compiler's balance.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `gesture-tap-foot-standing` asks for a ball of the foot as high at the raised beats as the stated degrees about the heel take it, for toes on the floor at the taps, a heel that stays, and hips that move to the other side. `gesture-tap-foot-seated` asks for a heel that rises by its stated degrees at half a cycle and returns, with the other foot still and a seated end. Unproven: they are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/expression/expressive/AutoMovieMotionHumanGestureRestless.ts#AutoMovieMotionHumanGestureRestless.impatientWait

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One hand phrase sets the arms, lets them rest while the foot taps, raises a wrist and puts it back. The tapping foot, the shifted weight, a look at the wrist and a breath by `Pose.add` hang on the instants of that phrase.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Beats without hands mark the taps, so the arms and the foot read one clock. The breath is a single authored swing of chest and shoulders. The wrist is held at a place the author may change, and its back is aimed at the root of the nose, so the watch faces the eyes from every place and on every body. Leaving the watch out drops its beats and its look and changes no other number.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `gesture-impatient-wait-crossed` asks both palms to lie on the opposite arms before and after the look, toes raised by the stated degrees, both eyes on the wrist, a head that turns to it and a wrist whose back is turned to the eyes within 15 degrees. `gesture-impatient-wait-low` reads the watch before the belly and asks the same of a wrist whose back then faces straight up. `gesture-impatient-wait-hips` taps the other foot without a watch and asks for hands on the hips throughout and a chest that opens in the last breath. Unproven: they are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/expression/expressive/AutoMovieMotionHumanGestureRestless.ts#AutoMovieMotionHumanGestureRestless.casualStretch

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The overhead stretch joins the hands in one beat and pushes them over the crown in the next, with an arched back and an alternating sway. The back arch braces both palms on the kidneys. The rolls need no hands: two repeated `Pose.add` operations draw loops of the shoulders, and the same two over a bowed head draw circles of the neck.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The arch of the upper and the lower back are two authored numbers. A roll comes from one swing that returns once per cycle and one that alternates, both at the authored count, and the compiler evaluates the curve. The bow, the way back and the tilt of a neck roll and its first side are parameters, and the neck and the head take half of each angle. The author may change both places of the overhead stretch.

Broken: the laced hands over the head are two places beside each other, `LACED_LOW` and `LACED_HIGH`, and the bent digits of `clasped`. They stand for hands that hold one another. On other hands the fingers miss or cross. Repair: give one hand the place and close both on each other once the compiler can join two hands of the acting performer without its name.

- satisfied: false

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The two overhead cases ask for joined hands, palms up 0.8 lengths of the hand or more above the crown, the stated arch and sway, and a yawn in the waking one. `gesture-stretch-backArch` asks for both palm contacts and both arches. `gesture-stretch-shoulderRoll` reads the shoulder at four instants of a loop. The three `gesture-stretch-neck*` cases ask for a crown that goes round the breastbone as often as stated, for the bow, the way back and the first side, and for a head that ends as it began.

Unproven: they are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/expression/expressive/AutoMovieMotionHumanGestureRestless.ts#AutoMovieMotionHumanGestureRestless.crackKnuckles

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The push is two beats of joined hands, folded in and then stretched out with the palms ahead. The press is a stroke of one fist going down while the other palm keeps its contact on the back of it.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

A press goes down by the authored metres from the fist's place, negated once. The pressing hand has the other hand's site as its only goal, so its way down is not stated a second time. The author may change every place.

Broken: the laced hands of the push are two places beside each other, `LACED_LOW` and `LACED_OUT`, and the bent digits of `clasped`, as in `casualStretch`. Repair: give one hand the place and close both on each other once the compiler can join two hands of the acting performer without its name.

- satisfied: false

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `gesture-crack-knuckles-push` asks the palms to stay close, to face ahead and to be 1.85 lengths of the hand or more ahead of the shoulder. `gesture-crack-knuckles-push-low` pushes them to a place of the author's own and asks for palms below the chest. `gesture-crack-knuckles-press` asks for the palm on the folded fist's back throughout and a fall of the stated metres at each of three named cracks. Unproven: they are written, not run. Repair: run them when the engine is finished.

- satisfied: false
