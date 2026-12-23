# src/templates/expression/expressive/AutoMovieMotionHumanCoSpeechTemplates.ts#AutoMovieMotionHumanCoSpeechTemplates.beatTime

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One call of `CoSpeech.beat` states the lifts and stresses of the asked hands. `besides` adds the author's head angles, lean, face and gaze through the pose, trunk, face and look primitives on the same clock. `gesturePlay` lays both over the entered posture in one part with `beat1` as the decisive instant.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Only the name of the last stress is assembled, from the authored count and whether a hold is stated. Every time passes unchanged to the clock, and both ends of a beat are places the compiler reads on the live body.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The cases `co-speech-beat-flick`, `-tap`, `-openPulse` and `-pinchPulse` play two beats with alternating hands and check the order of lift and stress, the palm's fall onto each stress and its rise between them, and the resting hand. The open pulse must open the index at the stress. `co-speech-beat-both-hands` checks both palms together. The case runner also audits continuity, joint range and balance over the whole play.

# src/templates/expression/expressive/AutoMovieMotionHumanCoSpeechTemplates.ts#AutoMovieMotionHumanCoSpeechTemplates.deictic

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Pointing is one beat of the hand phrase primitive. The form chooses the surface and digit shape: the index tip or the open palm at the end of a line, the thumb over the shoulder, or the palm touching the sternum. `handGesture` adds the return and the rest of the body on the same instants.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The helper `pointedPlace` nests frame declarations: a line aimed from the live shoulder at the target, a hand placed at the authored share of the arm on it, and a fingertip aimed on. A constant quarter turn only renames the aimed axis for the palm. No shoulder position, arm length or angle is read or multiplied by the template.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

Four cases point the index and the open palm with either hand at a target two metres to that side and ahead. The tip must lie at least 12 cm past the wrist along the diagonal to it for the whole hold, and the open palm must face up. `co-speech-deictic-thumbBack` asks for the thumb behind the wrist and `co-speech-deictic-self` for the palm meeting the sternum. Each checks that the other hand rests.

# src/templates/expression/expressive/AutoMovieMotionHumanCoSpeechTemplates.ts#AutoMovieMotionHumanCoSpeechTemplates.iconic

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Each shape is a single beat of the hand phrase: two facing palms, two cupped palms, a level hand over the floor, a nearly closed pinch, or a fingertip that follows an authored path in an authored frame as a trace stage. `handGesture` supplies the way there, the hold, the return and the rest of the body.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Half of the authored width goes to each hand's side of the middle, which only splits the author's number. The height is a metre offset above the root's frame, and the path keeps its authored seconds as one paced cycle. The compiler turns all of them into arm motion.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The cases `co-speech-iconic-span` and `-sphere` measure 0.4 m between the palms through the hold, and only the sphere may round the fingers. `-height` measures the right palm 1.1 m above the floor, palm down. `-tiny` keeps thumb and index apart but near. `-path` draws two equal legs in 1.2 s and measures the diagonal between the ends of the drawing.

# src/templates/expression/expressive/AutoMovieMotionHumanCoSpeechTemplates.ts#AutoMovieMotionHumanCoSpeechTemplates.metaphoric

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The five images are arrangements of hand beats: one beat for an offer, a repeated stroke of two opposed palms with an alternating head roll for a weighing, two beats for a sweep and a gathering, and one beat per step for a list of steps. The head roll is `Pose.add` on the instants of the strokes.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The template picks tables of authored places by the image and takes as many step places as the author counts. The two scales exchange their places by naming them in opposite order. The strokes and the roll share the authored count, and the compiler divides the interval between them.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

Five cases, one per image, check an upturned palm ahead of the elbow; scales that have changed heights and a head rolled to each side by the stated degrees at the matching shares of a weighing; a hand swept outward by 20 cm or more; hands that start apart and end together; and three steps outward on one level in order.

# src/templates/expression/expressive/AutoMovieMotionHumanCoSpeechTemplates.ts#AutoMovieMotionHumanCoSpeechTemplates.enumerate

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Every point is a beat of `CoSpeech.phrase`. In the extending form the counted hand stays at one place and changes its digit shape. In the tapping form it stays open while the other index tip touches the site of each finger in turn. The body's part follows the first and the last point.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

A table lists the shape and the finger of each point in both counting orders, and the template takes the first ones up to the authored count. The touched finger is named as a body site of the counted hand, so the compiler finds it wherever that hand is.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The cases `co-speech-enumerate-extend-index-first` and `-thumb-first` read each finger's middle joint at every point and require exactly the counted ones to be straight. `co-speech-enumerate-tap` and `-tap-thumb-first` require the free index to meet the right fingertip through each point's rest, for either hand. The order of points and rests is checked in the first three.

# src/templates/expression/expressive/AutoMovieMotionHumanCoSpeechTemplates.ts#AutoMovieMotionHumanCoSpeechTemplates.airQuotes

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Two raised hands in the two-finger shape form one beat of the hand phrase. A repeated `Pose.add` on the index and middle joints bends the marks between the beat's first and last stroke, over the shape the hands hold.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The three authored bends are written against the six joints of each hand's two fingers by name. The number of bends is the authored count and their seconds the authored cycle. No finger position is computed.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `co-speech-air-quotes` measures both hands: the index and the middle finger must have bent by the authored degrees a quarter of the way through, the index again at three quarters, and be back in between. The index tips must stand above the shoulders when the first mark begins, and the order of instants ends with the hold and the return.

# src/templates/expression/expressive/AutoMovieMotionHumanCoSpeechTemplates.ts#AutoMovieMotionHumanCoSpeechTemplates.dismissiveWave

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The flick is a repeated stroke of one hand between two places in a hand gesture, and the head's turn is an angle added over the same instants through `besides`. The turn is an operation of its own, so every angle the author states for the body, the head's among them, stays beside it.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The head turns by the authored degrees with the sign that leads away from the acting hand. That mirror sign is the only operation on a number here. How fast the wrist passes between the two places follows from the authored cycle in the compiler.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The cases `co-speech-dismiss-once` with the right hand and `-twice` with the left check that the middle fingertip stands above the wrist at first and hangs below it half a flick later, that the head has turned by the preset's degrees to the opposite side, and that the other hand stays where it was.

# src/templates/expression/expressive/AutoMovieMotionHumanCoSpeechTemplates.ts#AutoMovieMotionHumanCoSpeechTemplates.openPalmAppeal

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Both open hands arrive in one beat while `Trunk.lean` tips the trunk ahead from the hips and `FaceAct.express` shows the author's face, all on the instants of that beat. They leave together after the hold. The type takes the lean from `leanDegrees` alone, so a second one in `body` cannot be stated and lost.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The lean's degrees are handed on as an authored angle and the hands' place is stated on the chest, so it follows the leaning trunk by reference. Balance over the feet during the lean is left to the compiler.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `co-speech-open-palm-appeal` requires both palms to face up through the hold, 30 cm or more apart, the neck to have moved over the floor with the lean, and the inner brows to be raised at the stroke. The runner's audit judges balance and continuity of the lean.

# src/templates/expression/expressive/AutoMovieMotionHumanCoSpeechTemplates.ts#AutoMovieMotionHumanCoSpeechTemplates.emphasizingChop

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The chop is `beatTime` with one hand in one of two hand shapes. One `Pose.add` joins its group: the head bends into the first chop, stays bent through the last and rises to the end.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The template names the first and the last stress for the bend's rise and fall and copies the authored degrees. All chops share one struck place, so they stop at one level because they have one goal, not because a level was computed.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The cases `co-speech-chop-knife` and `-ring` require the right palm to fall 8 cm or more onto the first stress, both stresses to stop at one height within the site tolerance, and the head to be bent by the authored degrees at each of them. The left hand must stay at rest.

# src/templates/expression/expressive/AutoMovieMotionHumanCoSpeechTemplates.ts#AutoMovieMotionHumanCoSpeechTemplates.framing

## @evidence .agents/skills/contracts/templates.md#primitive-composition

A bracket is one beat of two flat palms. A frame that changes its width goes from one pair of places to another in two beats, and a partition sets the first hand in the first beat and the other in the second while the first keeps its place.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Each authored width is halved to either side of the middle. Which hand comes second is the other side of the one named first. The time between the two widths is the authored way, not a speed derived from them.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The cases `co-speech-frame-bracket`, `-narrow` and `-expand` measure the palms' sideways distance against each preset's width at the open and the final frame. `co-speech-frame-partition` requires the right hand to rest while the left is set, the left to keep its place while the right rises, and the two to stand 30 cm or more apart.

# src/templates/expression/expressive/AutoMovieMotionHumanCoSpeechTemplates.ts#AutoMovieMotionHumanCoSpeechTemplates.pausingHand

## @evidence .agents/skills/contracts/templates.md#primitive-composition

A request for a pause is one held beat of one hand. The form selects the soft open palm turned to the listener or the raised index beside the shoulder from two authored shapes.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

There is no arithmetic. The hold is the author's, the place and shape come from the chosen form, and the way there lasts as authored or as the performer's transport style gives it in the compiler.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `co-speech-pause-palm` requires the right palm to face ahead through the hold with the fingers above the wrist. `co-speech-pause-finger` requires the left index tip 12 cm or more above the wrist, that index straight and the middle finger folded. The hand that is not asked stays at rest in both.
