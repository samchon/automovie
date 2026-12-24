# src/primitives/human/authoring/gesture/AutoMovieMotionHumanCoSpeech.ts#AutoMovieMotionHumanCoSpeech.phrase

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

The function hands its beats to `handPhrase`, which returns a clock and operations. Each beat becomes a named phase, each hand a `reachArm` or `reachBoth` with goal, stroke or trace stages between those names, and each stated digit shape a `handSequence`. The one outcome is that the hands pass from beat to beat in the air and return only after the last. The compiler solves the arms, joins the goals and reads the places live.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The call path orders the author's beats and names their ends. A way without stated seconds becomes a `transport` length between the two places, or the `longest` of two hands' ways, and a run of strokes becomes `paced` with the author's count and cycle. The compiler evaluates all three. The return takes the first beat's authored approach when the author states no other. `handPlace` changes the sign of sideways terms for the right hand and multiplies no measure. The digits a hand may take are joint angles of one hand, from `handDigits`; the `@todo` there waits for digits that close until they touch what is named. A beat that recurs is written out each time; the `@todo` in `handPhrase` waits for one that is repeated on each cue.

- satisfied: false

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The suite `AutoMovieMotionHumanCoSpeech.test.ts` plays a two-beat phrase twice on a medium and a small body. It asks for the order of the beats, an upturned palm at both, the way outward between them on one level, a still hand through the hold and the hand back where it began. A place six forearms ahead must be refused on the arm that is sent there. `handPhrase.test.ts` checks a beat that leaves a hand out, the count and names of strokes, and the longest way of two hands. The co-speech cases play traced paths, touches and digit shapes.

- satisfied: true

# src/primitives/human/authoring/gesture/AutoMovieMotionHumanCoSpeech.ts#AutoMovieMotionHumanCoSpeech.beat

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Stresses are stated as lifts and strokes: `speechBeats` lists a `raised` and a `beat` for each count with the author's two places, and `handPhrase` turns the list into named phases and arm goals. A stress is an instant other actions and spoken words can be pinned to. How the arm swings between the two places belongs to the compiler.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The helper `speechBeats` loops over the author's count and copies the authored lift, stroke and hold onto each entry. The first lift takes the authored approach, or a `transport` length when none is stated, and later lifts take the authored rise. No beat height, speed or number is derived. The styles in `BEATS` are places and digit bends a caller can replace. Each stress is written out by a loop; the `@todo` in `speechBeats` waits for one lift and stroke that are repeated. The digits a hand may take are joint angles of one hand, from `handDigits`; the `@todo` there waits for digits that close until they touch what is named.

- satisfied: false

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The suite `AutoMovieMotionHumanCoSpeech.test.ts` plays three beats of the left hand twice on two bodies. It checks that every lift comes before its stress, that the palm falls at each of them, that it stays through the hold and that the right hand hangs still. The `co-speech-beat-*` cases play each of the four styles with one hand, the fingers that open at an open pulse, and both hands together. A beat's places are goals of the same hand phrase, whose suite asks for a refusal when the place is past the arm.

- satisfied: true

# src/primitives/human/authoring/gesture/AutoMovieMotionHumanCoSpeech.ts#AutoMovieMotionHumanCoSpeech.place

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

The result is one `proportional` frame target in the chest's heading: shares of the shoulder's half-width and the forearm, authored metres and two facing directions. The compiler reads the body's measures and the landmark the place is stated from at each film instant, so the same words place a tall and a small performer's hand.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Its only work is in `handPlace`, which turns the sign of the sideways share, metres and directions for the right hand, and names which axis of the surface follows the fingers and which the palm. Shares stay shares: no length of the body is read, multiplied or stored, and no pose is asked for.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The suite `AutoMovieMotionHumanCoSpeech.test.ts` plays one place with each hand of two bodies, twice. The palm must lie on the acting hand's side of the sternum, ahead of it and turned up through the hold, and a place beyond the arm must be refused on that arm. `handPlace.test.ts` checks that only sideways terms turn over, which axis each surface follows, and that a landmark of the acting side is measured from on every axis.

- satisfied: true
