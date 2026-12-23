# src/templates/everyday/tasks/AutoMovieMotionHumanHabit.ts#AutoMovieMotionHumanHabit.tuckHair

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `handPhrase` lays three goals of `Reach` and the digits of `Hand.sequence` on a clock, on the temple, over the ear and on the side of the neck. `Pose.add` bends the head and `FaceAct.express` shows the mood. No hair is moved.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The hand, the bend and the seconds are parameters. `TUCKS` are exported and stated as authored. The place over the ear and the bent fingers are authored constants in body measures. The bend takes its sign from the hand.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The cases `habit-tuck-hair-practical`, `habit-tuck-hair-shy` and `habit-tuck-hair-flirtatious` ask for the index pad on the temple, then within 8 cm of the ear and above it, then on the side of the neck, for the right, the left and both hands. They ask for the stated bend of the head to the side of the hand, none for both hands, and for a still other hand.

# src/templates/everyday/tasks/AutoMovieMotionHumanHabit.ts#AutoMovieMotionHumanHabit.hairFlip

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Two layers of `Pose.add` on the head cross between the instants `dipped` and `stroke`, and `FaceAct.express` shows the mood. The hands do nothing.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Every angle and every length of time is a parameter, and `FLIPS` are exported and stated as authored. The side gives the turn and the bend their signs.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The cases `habit-hair-flip-confident` and `habit-hair-flip-impatient` ask for the stated dip first, then for the stated turn, bend and lift to the left and to the right, for the seconds of the whip, and for a head that is back at the end.

# src/templates/everyday/tasks/AutoMovieMotionHumanHabit.ts#AutoMovieMotionHumanHabit.brushHairBack

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `handPhrase` brings the fingers of one hand to touch the forehead, the crown and the nape, or those of two hands to the temples, beside the crown and to the sides of the neck, by goals of `Reach`. The rest is `Pose.add` and `FaceAct.express`. No hair is moved.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The hands and the seconds are parameters, and `BRUSHES` are exported and stated as authored. The place of two hands beside the crown is an authored constant, 0.3 of half the breadth of the shoulders from the middle.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The cases `habit-brush-hair-casual` and `habit-brush-hair-grooming` ask one hand to touch the forehead, the crown and the nape in this order. `habit-brush-hair-stressed` asks two hands to touch the temples and the sides of the neck, to be within 10 cm of the crown between, and to rest there for the stated seconds. All ask for the stated head.

# src/templates/everyday/tasks/AutoMovieMotionHumanHabit.ts#AutoMovieMotionHumanHabit.tieHairUp

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Goals of `Reach.arm` bring both hands from the temples to the tail and draw it apart at last. The winding hand goes around a circle in one trace, bare or with the tie that `Grip.on` takes, and the same grip lets the tie be worn on the head. The other hand keeps its fingers bent by `Hand.sequence`. Hair and the stretch of the tie are not shown.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The tail, the radius, the number of turns and all seconds are parameters. `TAILS` and `TIE_PACE` are exported and stated as authored. The turns take their sense from the winding hand.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The cases `habit-tie-hair-mimed-low` and `habit-tie-hair-mimed-high` ask for both palms on the temples, for the left one within 16 cm of the nape or the crown afterwards, for a right hand at least 45 mm across after half a turn, and for a left hand that goes at least 3 cm out in the tug. `habit-tie-hair` also asks for the right hand on the tie from `tieTaken` to `tied`, off it afterwards, and for a tie within 2 cm of the back of the head.

# src/templates/everyday/tasks/AutoMovieMotionHumanHabit.ts#AutoMovieMotionHumanHabit.adjustGlasses

## @evidence .agents/skills/contracts/templates.md#primitive-composition

A pair that stays on is taken by `Grip.on` and worn again in the author's seat, with a second `Grip.on` where both temples are held. A pair that comes off is brought through its stops by one grip while the other hand holds each temple and `Mechanism.drive` turns its hinge. A chewed tip is brought to the lips by a goal of the held prop. Without glasses a goal of the index pad touches the bridge of the nose.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The seat, the places before the face and the chest, the degrees of the hinges and all seconds are the author's. The looks in `OVER_GLASSES` are exported and stated as authored. The left temple folds first, because it lies in front of the right one in this model.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `habit-push-glasses` asks for glasses that rise 1 to 2 cm in the right hand and are let go. `habit-peer-over-glasses` asks for a pair 15 to 26 mm off the bridge of the nose, with the stated chin and with the eyes up after the hand is gone. `habit-straighten-glasses` asks for both hands on both temples. `habit-fold-glasses` asks for the right hand on the rim all along, for a way of at least 25 cm down, and for each tip within 10 cm of the bridge after its fold, the right one farther away before it. `habit-chew-glasses` asks for the tip at the mouth and `habit-mime-glasses` for the finger on the nose.

# src/templates/everyday/tasks/AutoMovieMotionHumanHabit.ts#AutoMovieMotionHumanHabit.adjustHat

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `Grip.on` takes the brim and lets the hat be worn again in the author's seat. For two hands a second `Grip.on` holds the other side of the brim meanwhile.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The seat, which holds the tilt, and the seconds are the author's. The type chooses only which places of the brim are held.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The cases `habit-pull-brim`, `habit-tilt-hat-back` and `habit-seat-hat` ask for the hands on the named places of the brim, and for a front of the brim that goes down at least 20 mm, up at least 25 mm and down at least 25 mm.

# src/templates/everyday/tasks/AutoMovieMotionHumanHabit.ts#AutoMovieMotionHumanHabit.adjustTie

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The knot of the worn tie is slid by `Mechanism.drive` while `Grip.on` holds it. A second `Grip.on` holds the narrow blade where the author asks for it.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Each way of the knot, stated from where it stands as the action is entered, and all seconds are parameters; a knot that is tightened goes to the zero of its own joint. `KNOTS` are exported and stated as authored.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The cases `habit-tie-tighten`, `habit-tie-loosen` and `habit-tie-straighten` ask for the right hand on the knot, for a knot that goes up at least 35 mm, down at least 40 mm and down at least 4 mm at first, and for the left hand on the narrow blade in the first and off the tie in the others.

# src/templates/everyday/tasks/AutoMovieMotionHumanHabit.ts#AutoMovieMotionHumanHabit.tugCollar

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `handGesture` strokes the hooked index between the collar and a place off the neck by `Reach`, and `Pose.add` bends the head away. No collar is moved.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The pull, the bend, the strokes and the seconds are parameters, and `COLLAR_TUG` is exported and stated as authored. The place is the collar that the author names, or the front of the throat, which the parameter says.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `habit-tug-collar` asks for the index pad at the throat before and after, for the stated pull within 3 mm at both tugs, and for a head bent away from the hand.

# src/templates/everyday/tasks/AutoMovieMotionHumanHabit.ts#AutoMovieMotionHumanHabit.adjustLapels

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `twoStepGesture` brings both hands to the lapels and draws them down and in, by goals of `Reach` with the digits of `Hand.sequence`. No cloth is moved.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The metres down and in and all seconds are parameters, and `LAPEL_TUG` is exported and stated as authored. The hands stand before the lapels that the author names, or before the chest, which the parameter says.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `habit-adjust-lapels` asks for each palm within 14 cm of its side of the chest and then for the stated way down within 1 cm. The way in is not judged.

# src/templates/everyday/tasks/AutoMovieMotionHumanHabit.ts#AutoMovieMotionHumanHabit.adjustScarf

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `twoStepGesture` takes the closed hand from the hanging end over the other shoulder, or both hands from the loop down, by goals of `Reach`. The cloth is not moved.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The drop of the loop and all seconds are parameters, and `SCARVES` are exported and stated as authored. The end and the loop are those that the author names, or the chest and the throat, which the parameters say.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `habit-wrap-scarf` asks for a right palm on the right of the breastbone, then at least 8 cm on its left and above the left shoulder, with a still left hand. `habit-loosen-scarf` asks for both palms within 18 cm of the throat and then for the stated way down within 15 mm.

# src/templates/everyday/tasks/AutoMovieMotionHumanHabit.ts#AutoMovieMotionHumanHabit.twistRing

## @evidence .agents/skills/contracts/templates.md#primitive-composition

A goal of `Reach.arm` holds the hand that wears the ring before the body, `Grip.on` pinches the ring with the other one, and `Mechanism.drive` turns it.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The degrees, the number of turns, the place of the hand and the seconds are parameters. `AT_WAIST` is exported and stated as authored. The turns go forth and back by turns, as the parameter says.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `habit-twist-ring` asks for three turns in order with the right fingers on the ring from `ringHeld` to `ringLeft`, and for a ring that stays within 8 cm of the pad of the ring finger. The angle of the ring is not judged.

# src/templates/everyday/tasks/AutoMovieMotionHumanHabit.ts#AutoMovieMotionHumanHabit.adjustWatch

## @evidence .agents/skills/contracts/templates.md#primitive-composition

A goal of `Reach.arm` holds the wrist before the body. A shifted watch is taken by `Grip.on` and worn again in the author's seat. A crown is pinched by `Grip.on` and turned by `Mechanism.drive`.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The seat, the rolls, their degrees, the place of the wrist and the seconds are parameters.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `habit-nudge-watch` asks for the right hand on the case and for a watch 9 to 15 mm from the middle of the wrist after a shift of 12 mm. `habit-wind-watch` asks for four rolls in order with the fingers on the crown. The angle of the crown is not judged.

# src/templates/everyday/tasks/AutoMovieMotionHumanHabit.ts#AutoMovieMotionHumanHabit.fidgetNecklace

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `handGesture` strokes the fingertips on the chest between the pendant and a place beside it by `Reach`. The necklace itself is not moved.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The slide, the strokes and the seconds are parameters, and `NECKLACE_FIDGET` is exported and stated as authored. The place is the pendant that the author names, or the breastbone, which the parameter says.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `habit-fidget-necklace` asks for the right index pad on the breastbone before and after, and for a first stroke to the right of at least 0.8 of the stated slide.

# src/templates/everyday/tasks/AutoMovieMotionHumanHabit.ts#AutoMovieMotionHumanHabit.rollUpSleeves

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `handPhrase` holds each forearm out in its turn and brings the pads of the other hand to the cuff and up along the forearm by goals of `Reach`. `Pose.add` and `FaceAct.express` do the rest. No cloth is moved.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The arms, the shares of the forearm for each fold and the seconds are parameters. `SLEEVES` is exported and stated as authored. The place of a presented forearm is an authored constant.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `habit-roll-sleeves` asks for two folds on the left and then two on the right arm, for the other hand within 7 cm of the wrist first, within 17 cm of the elbow and at least 12 cm from the wrist at last, and for lowered brows at the end.

# src/templates/everyday/tasks/AutoMovieMotionHumanHabit.ts#AutoMovieMotionHumanHabit.pullCoatClosed

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `handPhrase` brings both hands to the edges and past each other before the breastbone by goals of `Reach`, after a way up at the collar where one is asked for. `Pose.add` lifts the shoulders. The cloth is not moved.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The edges, the seconds and whether the hands stay are parameters. `COATS` are exported and stated as authored. The places before the breastbone, with the right hand over the left one, are authored constants.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The cases `habit-pull-coat-closed` and `habit-pop-collar` ask for each palm on the other side of the breastbone, the right one ahead, with the shoulders raised 10 degrees. The first asks for hands that stay to the end within 1 cm, the second for hands that rise at least 4 cm at the collar first and are back at the end.

# src/templates/everyday/tasks/AutoMovieMotionHumanHabit.ts#AutoMovieMotionHumanHabit.dustOffClothes

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `handPhrase` strokes the hands between two places of the body for each place in the author's order, by `Reach`. The strokes on the shoulder, the front and the thighs touch at both ends. Those behind the seat go through the air close to it.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The places, their order, the strokes and the seconds are parameters, and `DUSTING` are exported and stated as authored. Which regions a place joins is written in one table of the template.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The cases `habit-dust-shoulder` and `habit-dust-smugShoulder` ask for the right fingers on the left shoulder and a stroke of at least 4 cm. `habit-dust-frontAndThighs` and `habit-dust-full` ask for the order of the places, for the palms on the chest and the hips, and for strokes down of at least 4 and 8 cm. `habit-dust-seat` asks for both palms within 18 cm of the seat, on their own sides, and strokes down of at least 6 cm.

# src/templates/everyday/tasks/AutoMovieMotionHumanHabit.ts#AutoMovieMotionHumanHabit.handsInPockets

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `handPhrase` brings the hands over the slits, in, and out the same way by goals of `Reach`, or leaves them in past the end. Fumbling is a stroke of the same phrase.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The pocket, the fingers, the strokes and the seconds are parameters. `POCKETS` and `POCKETED` are exported and stated as authored. They are places at the performer's body, not at a garment.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The cases `habit-pockets-trouserFront`, `habit-pockets-trouserBack` and `habit-pockets-coat` ask for palms that go down at least 6 cm to within 22 cm of the named side of the pelvis and stay there, and `habit-pockets-hoodieKangaroo` for palms that go in at least 5 cm and end within 22 cm of the hips. `habit-rummage-pocket` asks for a hand that rises at least 1 cm in its first stroke. No case has a garment, so the cloth is not judged.

# src/templates/everyday/tasks/AutoMovieMotionHumanHabit.ts#AutoMovieMotionHumanHabit.handsOutOfPockets

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `handPhrase` brings the hands from where they are to over the slits and back to rest by a goal of `Reach`.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The pocket and the seconds are parameters.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `habit-hands-out-of-pockets` follows an act that leaves the right hand in the pocket. It asks for a hand within 12 cm of the pocket at the start and at least 6 cm higher at `stroke`.

# src/templates/everyday/tasks/AutoMovieMotionHumanHabit.ts#AutoMovieMotionHumanHabit.wipeSweat

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Goals of `Reach` bring the back of the hand, or the site of a held cloth, to touch the far temple, the forehead and the near temple. A bare hand may go on to a place through the air.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The hand, the cloth and the seconds are parameters, and `SWEAT` is exported and stated as authored. The place of the flick is an authored constant.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `habit-wipe-sweat` asks for the back of the right hand on the left temple, the forehead and the right temple in this order, and then out past the right shoulder. `habit-wipe-sweat-cloth` asks the same three places of the cloth, which stays in the hand.

# src/templates/everyday/tasks/AutoMovieMotionHumanHabit.ts#AutoMovieMotionHumanHabit.wipeTears

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Goals of `Reach` bring the index pad, or the site of a held cloth, beside the bridge of the nose and to the cheek for each eye in its turn.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The eyes, their order, the metres from the nose and the seconds are parameters. `TEARS` is exported and stated as authored.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `habit-wipe-tears` asks for the left index pad within 25 mm of the bridge of the nose and then on the cheek, for the left eye and then for the right one.

# src/templates/everyday/tasks/AutoMovieMotionHumanHabit.ts#AutoMovieMotionHumanHabit.wipeMouth

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Goals of `Reach` bring the back of the hand from one corner of the mouth to the other, or the pads to the lips and off them as often as asked, bare or with a held cloth.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The half length of the stroke, the number, the lift and the length of the dabs and the seconds are parameters. `MOUTHS` are exported and stated as authored.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `habit-wipe-mouth-rough` asks for a back of the right hand within 35 mm of the mouth that goes at least 55 mm to the right. `habit-dab-mouth` asks for the cloth on the lips twice and off them between.

# src/templates/everyday/tasks/AutoMovieMotionHumanHabit.ts#AutoMovieMotionHumanHabit.shieldEyes

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `handGesture` brings the palm over the brow, or out before the eyes, by a goal of `Reach`. `Pose.add` turns the neck along the horizon or away from the light.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The turns and the seconds are parameters, and `SHADES` are exported and stated as authored. The two places of the hand are authored constants. The light is not named, so the face turns away from the raised hand.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `habit-horizon-visor` asks for a palm within 14 cm of the forehead that faces down, and for the stated turn of the neck to the left and then to the right. `habit-blinded` asks for a palm at least 20 cm ahead that faces out, the neck turned away and shut lids.

# src/templates/everyday/tasks/AutoMovieMotionHumanHabit.ts#AutoMovieMotionHumanHabit.coverEars

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `handGesture` brings both palms to touch the ears by goals of `Reach`. The duck is in `Pose.add`, `Trunk.lean` and `FaceAct.express`.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The seconds and the body are parameters. `LOUD_NOISE` is exported and stated as authored.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `habit-cover-ears` asks for both palms on both ears throughout the hold, for the stated shoulders and head, and for shut lids.

# src/templates/everyday/tasks/AutoMovieMotionHumanHabit.ts#AutoMovieMotionHumanHabit.pinchNose

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `handGesture` brings the hand before the nose by a goal of `Reach`, and `Hand.sequence` puts the thumb and the index pad on its two sides. The other hand strokes through the air in the same gesture.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The half breadth of the nose, the strokes and the seconds are parameters. `STENCH` is exported and stated as authored. The two ends of the waving are authored constants.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `habit-pinch-nose` asks for both pads of the right hand within 2 cm of the nose, on different sides of it, and for a left palm that goes at least 12 cm out in the first wave.

# src/templates/everyday/tasks/AutoMovieMotionHumanHabit.ts#AutoMovieMotionHumanHabit.coverMouth

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `handGesture` brings one hand to touch the mouth and, where asked, the other palm to touch the back of the first, by goals of `Reach`. A laugh is `Pose.add` on the chest and the shoulders.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The hands, the laugh and the seconds are parameters. `GASPS` are exported and stated as authored.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The cases `habit-cover-mouth-shock`, `habit-cover-mouth-horror`, `habit-cover-mouth-giggle` and `habit-cover-mouth-disgust` ask for the right fingers on the mouth throughout the hold and for the channel of the face that marks each. The first asks for the left palm on the back of the right hand, the second for a left hand that stays down, the third for the first shake of the chest and the last for the stated turn of the head.

# src/templates/everyday/tasks/AutoMovieMotionHumanHabit.ts#AutoMovieMotionHumanHabit.inspectNails

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `handPhrase` holds the bent fingers before the eyes by a goal of `Reach` and, where asked, strokes them on the chest and brings them back. `Look.at` follows the fingertips and `FaceAct.express` blows.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The rubs and the seconds are parameters, and `NAILS` are exported and stated as authored. The place before the eyes and the bent fingers are authored constants.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The cases `habit-inspect-nails` and `habit-buff-nails` ask for a right palm at least 15 cm ahead of the breastbone that faces back, for a middle finger bent at least 70 degrees and for a head turned to it within 25 degrees. The second asks for pursed lips, for the index tip on the left side of the chest and for a first rub of at least 3 cm.
