# src/templates/expression/expressive/AutoMovieMotionHumanGestureTouch.ts#AutoMovieMotionHumanGestureTouch.shush

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The index pad touches the mouth in one held hand beat with the finger upright. When glances are asked, one alternating `Pose.add` turns the head to the left and the right within the hold, and the finger goes with it.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The goal is a frame at the mouth's site with its directions taken from the head's heading. It only names axes. The glance is an authored angle over the instants of the hold.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The three `gesture-shush-*` cases use both hands. They ask the pad to meet the mouth through the hold, the tip to lie above the pad and the mouth above the wrist, and pursed lips. The urgent one asks for wide eyes, and the conspiratorial one for 18 degrees of turn to each side. Unproven: they are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/expression/expressive/AutoMovieMotionHumanGestureTouch.ts#AutoMovieMotionHumanGestureTouch.earCup

## @evidence .agents/skills/contracts/templates.md#primitive-composition

A curved hand is held behind the ear in one beat while `besides` turns the head and, when a source is named, a look recruits the eyes alone to it. The turn is an operation of its own beside the author's head angles. The type takes a source or the gaze of `body`, never both.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The hand's place is measured from the live ear, so it turns with the head, and the author may change any part of it. The authored degrees take the sign that brings the asked ear forward, on top of the head's own angles in `body`. The eyes' own angle to the source is found by the compiler.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `gesture-ear-cup` asks the palm to be within 1.1 breadths of the hand of the right ear and outside it, the head to have turned by the stated degrees, and that ear to lie 0.45 breadths of the hand or more ahead of the other. `gesture-ear-cup-source` turns the other way over a bow of the author's own, asks for the degrees of both and for both eyes to stay within half a degree of a point. Unproven: they are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/expression/expressive/AutoMovieMotionHumanGestureTouch.ts#AutoMovieMotionHumanGestureTouch.watchTap

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One arm holds the wrist up and the other index strokes between a frame over the dial and a touch on it, each touch a named event, in one hand beat. The author may name the dial's site on a worn watch and change the place where the arm shows it.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Without a named dial, the target is a declared frame at the wrist with the turn of the hand's back. The lift is the author's metres along the dial's normal. The tapping arm follows the other by these references.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `gesture-watch-tap` asks for the order of two taps, a tip within 0.55 breadths of the hand of the wrist at both, a first fall as long as the stated lift, and the hand's back up. `gesture-watch-tap-dial` names another dial and holds the arm at another place. It asks for a palm over the shoulder, for a finger that meets the dial at both taps and for one that hovers over it before. Unproven: they are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/expression/expressive/AutoMovieMotionHumanGestureTouch.ts#AutoMovieMotionHumanGestureTouch.chefsKiss

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Gathered fingertips touch the mouth in a first beat and open wide in a second. Two `FaceAct.express` operations follow one another, the kiss until the lips are left and the delight after, and the chin comes up with the hand.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Each face has a window named by the beats, so their exchange moves with the hands. The two faces, the lift, the four times and the place of the open hand are parameters, and the function computes no blend between them.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `gesture-chefs-kiss` asks the index tip to meet the mouth for the whole rest with the thumb beside it, the palm to go 0.8 lengths of the hand or more away, four straight fingers at the end, a pursed mouth that has given way to a smile, and the stated lift of the chin. `gesture-chefs-kiss-high` throws the other hand open at a place of the author's own and asks for a palm over the crown. Unproven: they are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/expression/expressive/AutoMovieMotionHumanGestureTouch.ts#AutoMovieMotionHumanGestureTouch.chinStroke

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One hand strokes between two skin contacts, the jaw on its own side and the chin, with the bent index under them. The upward look and the thoughtful face belong to the preset's body part.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Both ends are named sites of the face with contact at each of them. The function states no distance along the jaw and no speed, only the author's count and cycle.

Broken: `CRADLING` bends the thumb by three angles beside the index, and nothing brings it to the chin it is to hold. On a wide chin it goes into the skin and on a narrow one it stands off. Repair: put its pad on the other edge of the chin once the compiler plays a digit contact that slides with the stroke of its hand.

- satisfied: false

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `gesture-chin-stroke` asks the left index pad to meet the jaw at the first and the last instant and the chin half a stroke in, raised eyes at the stroke, and a right hand that rests. Unproven: it is written, not run. Repair: run it when the engine is finished.

- satisfied: false

# src/templates/expression/expressive/AutoMovieMotionHumanGestureTouch.ts#AutoMovieMotionHumanGestureTouch.templeRub

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Two pads of each asked hand touch the temple and then follow a circle on the skin as a trace stage. The hands circle in mirror image, and the author's face and head come along.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The circle is declared by its radius and its turns, and only the sign of the turns differs between the hands. Points on the circle and the give of the wrist are the compiler's.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `gesture-temple-rub` asks each middle pad to stay within a circle's width of its temple, to be a full diameter from its start half a circle later, and the eyes to be shut. Unproven: it is written, not run. Repair: run it when the engine is finished.

- satisfied: false

# src/templates/expression/expressive/AutoMovieMotionHumanGestureTouch.ts#AutoMovieMotionHumanGestureTouch.neckRub

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The palm strokes between the nape and the side of the neck with contact at both ends, and a repeated `Pose.add` on the four fingers squeezes once with each stroke.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The squeeze is three authored degrees written to the joints of four fingers. It shares the count of the strokes, so the two stay in step without any timing arithmetic in the template.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The cases `gesture-neck-rub-awkward` and `-stress` use opposite hands. The palm must meet the nape at the ends and the side of the neck half a stroke in, where the middle finger must have closed by the stated degrees. Unproven: they are written, not run. Repair: run them when the engine is finished.

- satisfied: false
