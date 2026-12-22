# src/templates/expression/expressive/AutoMovieMotionHumanGestureFeeling.ts#AutoMovieMotionHumanGestureFeeling.shrug

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The shoulders and the head rise and tip by added angles while the open hands arrive in a hand beat on the same instants. The form without hands plays the angles alone on a body clock, so a held prop stays in its grip. One hand raises one shoulder.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Raise and tilt are authored clinical degrees. The template gives the tilt the sign of its side and writes the raise to the shoulder it belongs to. The palms follow the rising chest frame in the compiler, with no correction here.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The four `gesture-shrug-*` cases ask for shoulders 1.5 cm or more higher, palms turned up and out past the shoulders for the forms with hands, and the head tilted by the stated degrees to either side. The form without hands asks for the exact shoulder angles and a palm that only rides along. The one-handed form asks the other shoulder and hand to stay.

# src/templates/expression/expressive/AutoMovieMotionHumanGestureFeeling.ts#AutoMovieMotionHumanGestureFeeling.palmsUp

## @evidence .agents/skills/contracts/templates.md#primitive-composition

An offer is one hand beat of the asked hands, held out ahead at the ribs with the palms up. It returns with the shared gesture clock and carries whatever the author adds for the rest of the body.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

There is one constant place for either hand. The function maps the asked sides onto it and passes the times through.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `gesture-palms-up` asks both palms to face up through the hold, the left one 12 cm or more ahead of its elbow and 20 cm or more to the left of the right one.

# src/templates/expression/expressive/AutoMovieMotionHumanGestureFeeling.ts#AutoMovieMotionHumanGestureFeeling.slump

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `Pose.add` carries the rounded chest, the fallen shoulders, the hanging arms and the bowed head together, with an optional face and gaze. Without a way back its window has no fall, so a next action starts from the slump.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Rounding, roll, drop and nod are the author's degrees at named joints. The upper arms are given the chest's own number so that they keep hanging, which repeats an authored value and derives none.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `gesture-slump` compares the chest, shoulder and head angles at the stroke with the stated ones, asks the crown to sink 2 cm or more, and asks the chest to be back at the end when a way back is given.

# src/templates/expression/expressive/AutoMovieMotionHumanGestureFeeling.ts#AutoMovieMotionHumanGestureFeeling.defeatedSlump

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The collapse is three `Pose.add` operations on one clock: the shoulders end their fall at `sagged`, the back at `stroke`, and the head begins only at `sagged`. All of them stay or leave together.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The order comes from the names of the windows and the authored seconds between them. The angles are the same ones the simple slump takes, split by joint, and the head's nod is stated once.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `gesture-defeated-slump` asks for shoulders fully rolled at `sagged` while the head has not moved, the full nod at `stroke`, and chest, head and drooping lids that are still there at the end of an action without a way back.

# src/templates/expression/expressive/AutoMovieMotionHumanGestureFeeling.ts#AutoMovieMotionHumanGestureFeeling.squareShoulders

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Added angles open the chest, draw the shoulders back and level the chin, and `Hand.shape` closes both fists when asked. Fists and bearing end at the same instant.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Four authored amounts are written to their joints with the sign of their direction. The flag for the fists adds two operations or none. Nothing else is decided by the function.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `gesture-square-shoulders` compares chest and shoulder angles, asks for folded index fingers and for the bearing to be gone at the end. `gesture-square-shoulders-open` leaves the fists and the way back out and asks for unbent fingers and a chest and head that keep their angles to the end.

# src/templates/expression/expressive/AutoMovieMotionHumanGestureFeeling.ts#AutoMovieMotionHumanGestureFeeling.dropToKnees

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The fall is the kneeling transition of `Base.prepareKneelTransition` as the base, with the head bowing from the first knee's touch and the face shown over it. The hands hang or brace on the thighs through the same primitive.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The transition supplies its own clock from the authored seconds, and this template uses its instants by name. The bend of the trunk is an authored pitch. Descent, foot placement and balance are computed by the compiler.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `gesture-drop-to-knees` asks for the right shin at the floor at the first contact, the left once settled, the stated nod, the stated seconds on the knees and a kneeling end. `gesture-drop-to-knees-braced` starts with the left knee and asks both palms to meet the thighs.

# src/templates/expression/expressive/AutoMovieMotionHumanGestureFeeling.ts#AutoMovieMotionHumanGestureFeeling.prayer

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The left hand takes its place and the right palm lies on it by a contact goal, in one held beat. The form chooses among chest, nose, brow and clasped fingers. A bow is the lean and head angle of the shared body part.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The joined hands are placed from the live sternum, nose or nose bridge, so they stay with a bowing head by reference. No offset between the two palms is stated, because one is the goal of the other.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The six presets play as `gesture-prayer-*`. Each asks the palms to meet through the hold with the fingers up, the head to nod by the stated degrees, the hands to be below the chin or near the nose or the brow by form, and the neck to come forward when a lean is stated.

# src/templates/expression/expressive/AutoMovieMotionHumanGestureFeeling.ts#AutoMovieMotionHumanGestureFeeling.pleadBeg

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Clasped hands shake in a repeated stroke of the left arm, and the right palm keeps its contact with the left. A repeated `Pose.add` on the spine sways the trunk with each shake.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Only one arm has a path. The other follows as a contact, so no second path is worked out. The sway takes the authored degrees and the shake's own count.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `gesture-plead-beg` asks the palms to stay together through the shakes and the hold, to be 3 cm or more lower half a shake in and back at the same height after the last, and the inner brows to be raised.

# src/templates/expression/expressive/AutoMovieMotionHumanGestureFeeling.ts#AutoMovieMotionHumanGestureFeeling.facepalm

## @evidence .agents/skills/contracts/templates.md#primitive-composition

A single slap is one touching hand beat on the forehead. A slide is three such beats, on the forehead, the bridge of the nose and the mouth, with the same hand never leaving the skin's goals between them.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The way down the face is stated by the three skin sites it passes and an authored time or pace for each leg. The path over the nose between two sites is the compiler's.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `gesture-facepalm` asks the right palm to meet the forehead through the hold with the eyes shut and the left hand still. `gesture-facepalm-slide` asks the left palm to meet each of the three sites at its named instant, in order.

# src/templates/expression/expressive/AutoMovieMotionHumanGestureFeeling.ts#AutoMovieMotionHumanGestureFeeling.pinchBridge

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One held beat brings the hand before the nose, and its digits close by two contacts, the thumb's pad on the near flank of the bridge and the index pad on the far one.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The width between the pads is the author's, split to the two sides of the live site on the bridge. The fingers' joint angles that reach these flanks are solved by the compiler.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case for each side asks both pads to lie within 2.5 cm of the bridge through the hold, with the thumb on the acting hand's own side of the index by 1 cm or more, closed eyes and a still other hand.

# src/templates/expression/expressive/AutoMovieMotionHumanGestureFeeling.ts#AutoMovieMotionHumanGestureFeeling.headInHands

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Standing, both palms touch the temples or the cheeks in one hand beat. Propped, two `Reach.arm` goals set the elbows on the stated places, added angles fold the forearms, and `Trunk.head` brings the forehead to the point between the palms.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Where the elbows rest is the author's frame, and the forearms' fold and turn are authored degrees. The forehead's goal lies between two live palm sites, so the height of the hands is read and never estimated.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The two standing cases ask the palms to meet the temples or the cheeks. The two seated cases prop the elbows on the knees and on the front of the thighs. They ask for the elbow contacts through the hold, a seated end, and, on the knees, a forehead within 12 cm of each palm.
