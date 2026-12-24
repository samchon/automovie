# src/templates/expression/expressive/AutoMovieMotionHumanGestureFeeling.ts#AutoMovieMotionHumanGestureFeeling.shrug

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The shoulders and the head rise and tip by added angles while the open hands arrive in a hand beat on the same instants. The form without hands plays the angles alone on a body clock, so a held prop stays in its grip. One hand raises one shoulder.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Raise and tilt are authored clinical degrees. The template gives the tilt the sign of its side and writes the raise to the shoulder it belongs to. The open hands take a place in shares of the shoulders and the forearm that `at` changes, and they follow the rising chest frame in the compiler, with no correction here.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The four `gesture-shrug-*` cases ask for shoulders 0.2 breadths of the hand or more higher, palms turned up and out past the shoulders for the forms with hands, and the head tilted by the stated degrees to either side. The form without hands asks for the exact shoulder angles and a palm that only rides along. The one-handed form asks the other shoulder and hand to stay. Unproven: they are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/expression/expressive/AutoMovieMotionHumanGestureFeeling.ts#AutoMovieMotionHumanGestureFeeling.palmsUp

## @evidence .agents/skills/contracts/templates.md#primitive-composition

An offer is one hand beat of the asked hands, held out ahead at the ribs with the palms up. It returns with the shared gesture clock and carries whatever the author adds for the rest of the body.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

There is one place for either hand, in shares of the shoulders and the forearm, and `at` changes any part of it. The function maps the asked sides onto it and passes the times through.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `gesture-palms-up` asks both palms to face up through the hold, the left one 1.35 breadths of the hand or more ahead of its elbow and 1.05 lengths of the hand or more to the left of the right one. `gesture-palms-up-low` changes the place of one hand and asks for it below the belly and outside the shoulder, with the other still. Unproven: they are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/expression/expressive/AutoMovieMotionHumanGestureFeeling.ts#AutoMovieMotionHumanGestureFeeling.slump

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `Pose.add` carries the rounded chest, the fallen shoulders and the bowed head, a hand phrase lets the empty arms hang from the shoulders or leaves them as they lie, and a face and a gaze may join. Without a way back nothing returns, so a next action starts from the slump.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Rounding, roll, drop and nod are the author's degrees at named joints, and no other joint answers them. Broken: `HANGING` states the direction and the stretch of an arm at ease, 8 degrees outward so that it passes the hip, which holds only for hips of an average breadth. Repair: let the arm go when a limb can hang by its own weight beside the body, as the `@todo` says.

- satisfied: false

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `gesture-slump` compares the chest, shoulder and head angles at the stroke with the stated ones, asks both arms to hang down almost straight from the bent back and the crown to sink 0.25 breadths of the hand or more, and asks the chest to be back at the end when a way back is given. `gesture-slump-kept` asks that arms which are kept do not turn in their shoulders or elbows. Unproven: they are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/expression/expressive/AutoMovieMotionHumanGestureFeeling.ts#AutoMovieMotionHumanGestureFeeling.defeatedSlump

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The collapse is three `Pose.add` operations on the clock of one hand phrase: the shoulders end their fall at `sagged` with the arms hanging, the back at `stroke`, and the head begins only at `sagged`. All of them stay or leave together.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The order comes from the names of the windows and the authored seconds between them. The angles are the same ones the simple slump takes, split by joint, and the head's nod is stated once. Broken: the arms hang at the place `HANGING`, whose 8 degrees outward pass hips of an average breadth only. Repair: let the arm go when a limb can hang by its own weight beside the body, as the `@todo` says.

- satisfied: false

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `gesture-defeated-slump` asks for shoulders fully rolled at `sagged` while the head has not moved, the full nod at `stroke`, arms that hang down almost straight from `sagged` on, and chest, head and drooping lids that are still there at the end of an action without a way back. Unproven: it is written, not run. Repair: run it when the engine is finished.

- satisfied: false

# src/templates/expression/expressive/AutoMovieMotionHumanGestureFeeling.ts#AutoMovieMotionHumanGestureFeeling.squareShoulders

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Added angles open the chest, draw the shoulders back and level the chin, and `Hand.shape` closes both fists when asked. Fists and bearing end at the same instant.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Four authored amounts are written to their joints with the sign of their direction. The flag for the fists adds two operations or none. Nothing else is decided by the function.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `gesture-square-shoulders` compares chest and shoulder angles, asks for folded index fingers and for the bearing to be gone at the end. `gesture-square-shoulders-open` leaves the fists and the way back out and asks for unbent fingers and a chest and head that keep their angles to the end. Unproven: they are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/expression/expressive/AutoMovieMotionHumanGestureFeeling.ts#AutoMovieMotionHumanGestureFeeling.dropToKnees

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The fall is the kneeling transition of `Base.prepareKneelTransition` as the base, with the head bowing from the first knee's touch and the face shown over it. The hands hang or brace on the thighs through the same primitive.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The transition supplies its own clock from the authored seconds, and this template uses its instants by name. The bend of the trunk is an authored pitch. Descent, foot placement and balance are computed by the compiler.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `gesture-drop-to-knees` asks for the right shin at the floor at the first contact, the left once settled, the stated nod, the stated seconds on the knees and a kneeling end. `gesture-drop-to-knees-braced` starts with the left knee and asks both palms to meet the thighs. Unproven: they are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/expression/expressive/AutoMovieMotionHumanGestureFeeling.ts#AutoMovieMotionHumanGestureFeeling.prayer

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The left hand takes its place and the right palm lies on it by a contact goal, in one held beat. The form chooses among chest, chin, nose, brow, crown and laced fingers. A bow is the lean and head angle of the shared body part.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The joined hands are placed from the live sternum, chin, nose, nose bridge or crown, so they stay with a bowing head by reference, and `at` changes the place. No offset between the two palms is stated, because one is the goal of the other. Broken: the laced forms bend the fingers by the constant angles of `clasped` in `handDigits.ts`, which stand for fingers that lie between those of the other hand. Repair: close both hands on each other as interlaced when a joining can name the performer's own hand, as the `@todo` at `joinedHands.PLACES` says.

- satisfied: false

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The six presets play as `gesture-prayer-*`. Each asks the palms to meet through the hold with the fingers up, the head to nod by the stated degrees, the hands to be below the chin or near the nose or the brow by form, and the neck to come forward when a lean is stated. Three more cases ask the forms that no preset takes, under the chin, laced under the chin and over the crown. That the laced fingers lie between each other is asked by none. Unproven: they are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/expression/expressive/AutoMovieMotionHumanGestureFeeling.ts#AutoMovieMotionHumanGestureFeeling.pleadBeg

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Clasped hands shake in a repeated stroke of the left arm, and the right palm keeps its contact with the left. A repeated `Pose.add` on the spine sways the trunk with each shake.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Only one arm has a path, whose two ends `at` and `to` change. The other follows as a contact, so no second path is worked out. The sway takes the authored degrees and the shake's own count. Broken: the laced fingers are the constant angles of `clasped` in `handDigits.ts`, which stand for a contact. Repair: close both hands on each other as interlaced when a joining can name the performer's own hand, as the `@todo` at `joinedHands.PLACES` says.

- satisfied: false

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `gesture-plead-beg` asks the palms to stay together through the shakes and the hold, to be 0.35 breadths of the hand or more lower half a shake in and back at the same height after the last, and the inner brows to be raised. Unproven: it is written, not run. Repair: run it when the engine is finished.

- satisfied: false

# src/templates/expression/expressive/AutoMovieMotionHumanGestureFeeling.ts#AutoMovieMotionHumanGestureFeeling.facepalm

## @evidence .agents/skills/contracts/templates.md#primitive-composition

A single slap is one touching hand beat on the forehead. A slide is three such beats, on the forehead, the bridge of the nose and the mouth, with the same hand never leaving the skin's goals between them.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The way down the face is stated by the three skin sites it passes and an authored time or pace for each leg. The path over the nose between two sites is the compiler's.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `gesture-facepalm` asks the right palm to meet the forehead through the hold with the eyes shut and the left hand still. `gesture-facepalm-slide` asks the left palm to meet each of the three sites at its named instant, in order. Unproven: they are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/expression/expressive/AutoMovieMotionHumanGestureFeeling.ts#AutoMovieMotionHumanGestureFeeling.pinchBridge

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One held beat brings the hand before the nose, and its digits close by two contacts, the thumb's pad on the near flank of the bridge and the index pad on the far one.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The width between the pads is the author's share of the head's radius, split to the two sides of the live site on the bridge. The thumb's and the index finger's joint angles that reach these flanks are solved by the compiler, and the other fingers fold by authored degrees and touch nothing.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case for each side asks each pad to lie half the stated width from the middle of the bridge through the hold, within the compiler's site tolerance, with the thumb on the acting hand's own side of the index by 0.12 breadths of the hand or more, closed eyes and a still other hand. Unproven: they are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/expression/expressive/AutoMovieMotionHumanGestureFeeling.ts#AutoMovieMotionHumanGestureFeeling.headInHands

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Standing, both palms touch the temples or the cheeks in one hand beat. Propped, two `Reach.arm` goals set the elbows on the stated places, added angles fold the forearms, and `Trunk.head` brings the forehead to the point between the palms.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Where the elbows rest is the author's frame. The forehead's goal lies between two live palm sites, so the height of the hands is read and never estimated. Broken: `foldDegrees` and `turnDegrees` stand for palms that lie on the face over propped elbows, and the two presets state one pair of angles for a knee and for a desk, which bring the palms to the brow of one body only. Repair: name the face as the goal of each palm when an arm can brace its own elbow, as the `@todo` says.

- satisfied: false

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The two standing cases ask the palms to meet the temples or the cheeks. The two seated cases prop the elbows on the knees and on the front of the thighs. They ask for the elbow contacts through the hold, for the forehead on the skin of both palms and within a hand's breadth of the middle of each, and for a seated end. Unproven: they are written, not run. Repair: run them when the engine is finished.

- satisfied: false
