# src/templates/expression/expressive/AutoMovieMotionHumanCoSpeechTemplates.ts#AutoMovieMotionHumanCoSpeechTemplates.beatTime

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One call of `CoSpeech.beat` states the lifts and stresses of the asked hands. `besides` adds the author's head angles, lean, face and gaze through the pose, trunk, face and look primitives on the same clock. `gesturePlay` lays both over the entered posture in one part with `beat1` as the decisive instant.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Only the name of the last stress is assembled, from the authored count and whether a hold is stated. Every time passes unchanged to the clock, and both ends of a beat are places the compiler reads on the live body.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The cases `co-speech-beat-flick`, `-tap`, `-openPulse` and `-pinchPulse` play two beats with alternating hands and check the order of lift and stress, the palm's fall onto each stress and its rise between them, and the resting hand. The open pulse must open the index at the stress. `co-speech-beat-both-hands` checks both palms together. The case runner also audits continuity, joint range and balance over the whole play. Unproven: they are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/expression/expressive/AutoMovieMotionHumanCoSpeechTemplates.ts#AutoMovieMotionHumanCoSpeechTemplates.deictic

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Pointing is one beat of the hand phrase primitive. The form chooses the surface and digit shape: the index tip or the open palm at the end of a line, the thumb over the shoulder at a place the author may change, or the palm touching the sternum or the skin the author names. `handGesture` adds the return and the rest of the body on the same instants.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The helper `pointedPlace` nests frame declarations: a line aimed from the live shoulder at the target, a wrist placed at the authored share of the arm on it, and a fingertip aimed on from as far beyond as the hand is long. A constant quarter turn only renames the aimed axis for the palm. No shoulder position, arm length or angle is read or multiplied by the template.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

Four cases point the index and the open palm with either hand at a target two metres to that side and ahead. The tip must lie at least 1.35 breadths of the hand past the wrist along the diagonal to it for the whole hold, the wrist must lie at the stated share of the arm's length from the shoulder, and the open palm must face up. `co-speech-deictic-thumbBack` asks for the thumb behind the wrist and `co-speech-deictic-self` for the palm meeting the sternum. Each checks that the other hand rests. `co-speech-deictic-self-heart` lays the right palm on the left chest instead. Unproven: they are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/expression/expressive/AutoMovieMotionHumanCoSpeechTemplates.ts#AutoMovieMotionHumanCoSpeechTemplates.iconic

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Each shape is a single beat of the hand phrase: two facing palms, two cupped palms, a level hand over the floor, a nearly closed pinch, or a fingertip that follows an authored path in an authored frame as a trace stage. `handGesture` supplies the way there, the hold, the return and the rest of the body.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Half of the authored width goes to each hand's side of the middle, which only splits the author's number. The height is a metre offset above the root's frame, and the path keeps its authored seconds as one paced cycle. The author's `at` and `beside` replace any part of the place beside the stated size. Broken: `CUPPED` of `AutoMovieMotionHumanCoSpeechTemplates.ts` holds the finger angles of one ball of about 0.2 m for a ball of any size, unless the author states `fingers`. Repair: let each fingertip meet the shown ball once a digit of `Hand.sequence` takes a contact that rolls round a sphere, as its `@todo` says.

- satisfied: false

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The cases `co-speech-iconic-span` and `-sphere` measure 0.4 m between the palms through the hold, and every finger to be bent as declared, round for the sphere and straight for the span. `-height` measures the right palm 1.1 m above the floor, palm down. `-tiny` keeps thumb and index apart but near. `-path` draws two equal legs in 1.2 s and measures the diagonal between the ends of the drawing. `-small-ball` shows a ball of 12 cm higher up and checks the author's own digits. Unproven: they are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/expression/expressive/AutoMovieMotionHumanCoSpeechTemplates.ts#AutoMovieMotionHumanCoSpeechTemplates.metaphoric

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The five images are arrangements of hand beats: one beat for an offer, a repeated stroke of two opposed palms with an alternating head roll for a weighing, two beats for a sweep and a gathering, and one beat per step for a list of steps. The head roll is `Pose.add` on the instants of the strokes.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The template picks authored places by the image and puts the author's changes over them. Each further step lies the authored distance farther out than the last, a plain multiple. The two scales exchange their places by naming them in opposite order. The strokes and the roll share the authored count, and the compiler divides the interval between them. Broken: a gathering ends with the digits of `CUPPED`, which fit one size of heap whatever the width of `to`. Repair: the same as for the shown ball, on which its `@todo` waits.

- satisfied: false

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

Six cases, one per image and a second list of steps, check an upturned palm ahead of the elbow; scales that have changed heights and a head rolled to each side by the stated degrees at the matching shares of a weighing; a hand swept outward by 2.25 of its breadths or more; hands that start apart and end together; three steps outward on one level in order; and five closer ones that begin where the author says. Unproven: they are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/expression/expressive/AutoMovieMotionHumanCoSpeechTemplates.ts#AutoMovieMotionHumanCoSpeechTemplates.enumerate

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Every point is a beat of `CoSpeech.phrase`. In the extending form the counted hand stays at one place and changes its digit shape. In the tapping form it stays open while the other index tip touches the site of each finger in turn. After five points the hands change their parts. The body's part follows the first and the last point.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

A table lists the shape and the finger of the five points of a hand in both counting orders. Any count is played: every five points begin the table again on the other hand, which the description says. The touched finger is named as a body site of the counted hand, so the compiler finds it wherever that hand is. The author's `at` replaces any part of that hand's place.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The cases `co-speech-enumerate-extend-index-first` and `-thumb-first` read each finger's middle joint at every point and require exactly the counted ones to be straight. `co-speech-enumerate-tap` and `-tap-thumb-first` require the free index to meet the right fingertip through each point's rest, for either hand. The order of points and rests is checked in the first three. `-extend-seven` requires two fingers of the other hand beside the five of the first, and `-tap-six` requires the hands to change at the sixth point. Unproven: they are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/expression/expressive/AutoMovieMotionHumanCoSpeechTemplates.ts#AutoMovieMotionHumanCoSpeechTemplates.airQuotes

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Two raised hands in the two-finger shape form one beat of the hand phrase. A repeated `Pose.add` on the index and middle joints bends the marks between the beat's first and last stroke, over the shape the hands hold.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The three authored bends are written against the six joints of each hand's two fingers by name. The number of bends is the authored count and their seconds the authored cycle. No finger position is computed. The author's `at` replaces any part of the place of the hands.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `co-speech-air-quotes` measures both hands: the index and the middle finger must have bent by the authored degrees a quarter of the way through, the index again at three quarters, and be back in between. The index tips must stand above the shoulders when the first mark begins, and the order of instants ends with the hold and the return. Unproven: it is written, not run. Repair: run it when the engine is finished.

- satisfied: false

# src/templates/expression/expressive/AutoMovieMotionHumanCoSpeechTemplates.ts#AutoMovieMotionHumanCoSpeechTemplates.dismissiveWave

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The flick is a repeated stroke of one hand between two places in a hand gesture, and the head's turn is an angle added over the same instants through `besides`. The turn is an operation of its own, so every angle the author states for the body, the head's among them, stays beside it.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The head turns by the authored degrees with the sign that leads away from the acting hand. That mirror sign is the only operation on a number here. How fast the wrist passes between the two places follows from the authored cycle in the compiler. The author's `from` and `to` replace any part of the two places.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The cases `co-speech-dismiss-once` with the right hand and `-twice` with the left check that the middle fingertip stands above the wrist at first and hangs below it half a flick later, that the head has turned by the preset's degrees to the opposite side, and that the other hand stays where it was. Unproven: they are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/expression/expressive/AutoMovieMotionHumanCoSpeechTemplates.ts#AutoMovieMotionHumanCoSpeechTemplates.openPalmAppeal

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Both open hands arrive in one beat while `Trunk.lean` tips the trunk ahead from the hips and `FaceAct.express` shows the author's face, all on the instants of that beat. They leave together after the hold. The type takes the lean from `leanDegrees` alone, so a second one in `body` cannot be stated and lost.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The lean's degrees are handed on as an authored angle and the hands' place is stated on the chest, so it follows the leaning trunk by reference. Balance over the feet during the lean is left to the compiler. The author's `at` replaces any part of that place.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `co-speech-open-palm-appeal` requires both palms to face up through the hold, 1.55 lengths of the hand or more apart, the neck to have moved over the floor with the lean, and the inner brows to be raised at the stroke. The runner's audit judges balance and continuity of the lean. Unproven: it is written, not run. Repair: run it when the engine is finished.

- satisfied: false

# src/templates/expression/expressive/AutoMovieMotionHumanCoSpeechTemplates.ts#AutoMovieMotionHumanCoSpeechTemplates.emphasizingChop

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The chop is `beatTime` with one hand in one of two hand shapes. One `Pose.add` joins its group: the head bends into the first chop, stays bent through the last and rises to the end.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The template names the first and the last stress for the bend's rise and fall and copies the authored degrees. All chops share one struck place, so they stop at one level because they have one goal, not because a level was computed. The author's `raised` and `struck` replace any part of the two places.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The cases `co-speech-chop-knife` and `-ring` require the right palm to fall 0.9 breadths of the hand or more onto the first stress, both stresses to stop at one height within the site tolerance, and the head to be bent by the authored degrees at each of them. The left hand must stay at rest. The ring must keep the index tip on the thumb tip at both stresses. Unproven: they are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/expression/expressive/AutoMovieMotionHumanCoSpeechTemplates.ts#AutoMovieMotionHumanCoSpeechTemplates.framing

## @evidence .agents/skills/contracts/templates.md#primitive-composition

A bracket is one beat of two flat palms. A frame that changes its width goes from one pair of places to another in two beats, and a partition sets the first hand in the first beat and the other in the second while the first keeps its place.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Each authored width is halved to either side of the middle. Which hand comes second is the other side of the one named first. The time between the two widths is the authored way, not a speed derived from them. The author's `at` changes the height, the distance and the turn of both hands beside the width.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The cases `co-speech-frame-bracket`, `-narrow` and `-expand` measure the palms' sideways distance against each preset's width at the open and the final frame. `co-speech-frame-partition` requires the right hand to rest while the left is set, the left to keep its place while the right rises, and the two to stand 1.55 lengths of the hand or more apart. Unproven: they are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/expression/expressive/AutoMovieMotionHumanCoSpeechTemplates.ts#AutoMovieMotionHumanCoSpeechTemplates.pausingHand

## @evidence .agents/skills/contracts/templates.md#primitive-composition

A request for a pause is one held beat of one hand. The form selects the soft open palm turned to the listener or the raised index beside the shoulder from two authored shapes.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

There is no arithmetic. The hold is the author's, the place and shape come from the chosen form, and the way there lasts as authored or as the performer's transport style gives it in the compiler. The author's `at` replaces any part of the place.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `co-speech-pause-palm` requires the right palm to face ahead through the hold with the fingers above the wrist. `co-speech-pause-finger` requires the left index tip 1.35 breadths of the hand or more above the wrist and every finger bent as the sign declares. The hand that is not asked stays at rest in both. Unproven: they are written, not run. Repair: run them when the engine is finished.

- satisfied: false
