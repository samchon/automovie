# src/templates/expression/expressive/AutoMovieMotionSign.ts#AutoMovieMotionSign.give

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`AutoMovieMotionSign.ts` passes one entry to `shown`. `posed` takes a table entry or the authored pose, mirrors an omitted second hand when requested and drops the far pose when no visit calls for it. `shown` declares the arrival, offsets the last visit by the full passes and optional half pass, then declares `leaves` after the hold. Only `end` reads the return duration or instant. Both `grip.home` and `bent` target `@Sign/end`, including when `back` names `@Reaction/goes/stands`. A null return omits both trips home. The nested gesture, `Reach.repeat`, `Passage.repeat`, rests, eyes and keyed postures stay in the interruptible `way`. `rolls` and `alike` default to false. Finger and bend parts in `Passage.repeat` pass through `times.overlap`. `AutoMovieMotionSign.test.ts` compares the declared approach shares for 0 and 0.35. `visitAt` declares each short stroke, delayed first far shape, fading key and final half pass as an offset from `shown`. A shape present only at the near pose stays in one `Posture.show` while the other hand cycles. A shape first specified at the far pose starts there. Each repeated part keeps the compiler’s own per-pass overlap.

`AutoMovieMotionSign.test.ts` reads repeating passes, fading, held and changing fingers, that a kept shape is stated once and a changed one at each pose, a face held through passes, the mirrored hand and the return to `stood`. `AutoMovieMotionSign.bodies.test.ts` plays both thumbs and calls `assertJoined` at `begin`, `shown`, `leaves` and `end`; a local run passed the six selected body cases and skipped three. `AutoMovieMotionExpressive.manner.test.ts` varies arrival and stay of a thumb through `checkVaried`.

Earlier CI passed all 63 cases in the three cited Motions test files. Those results predate the current test changes.

`AutoMovieMotionSign.bodies.test.ts` compares grouped and separate head and neck performances every eighth of a second. Both stop at the reversals and return to zero at the stated instant of 2 s. The reader must preserve the event order and one-sided rates at `shown`, `leaves` and `end`. `AutoMovieMotionSign.test.ts` checks that omitted `rolls` and `alike` act like false. Rolling opens the palm turn alone and `alike` reverses the pad frame alone. The two Sign files and `AutoMovieMotionExpressive.manner.test.ts` previously passed 69/69 locally.

Previously `shown` gave `grip.home` and `bent` separate copies of a numeric `back` preference. A hand subject to a reach limit could finish after the public `end` and the facial keys. Motions now binds both to one finish. The cited runs predate that change. Recovery under retiming and interruption and the `Reaction.give` hand return still need matching playback.

Motions needs the visit times and one-sided rates for a short stroke, a fading bend and the last half pass compared against the authored period. The fixed hand must retain its shape while the other cycles, also through a moving interruption.

For each visit, compare the hand in the pose’s named reference frame and the fingertips relative to the palm. Use 0.5% of the rest hand span for final position and hand-size error and 0.5° for full orientation, including wrist twist. The timing of the faded keys and the authored bend values require independent comparisons.

`posed` passes each meeting’s directions through `sharedDirections` under distinct near and far names. `shown` includes point meetings even without a hand role. The release and child visits share the sign’s staged period. Motions still needs a non-hand meeting and both return choices compared through a repeated sign with a drawn period.

`fingerRoles` separates a finger shape held across visits from the individual stroke shapes. `shown` assigns the release directly to the final visit and uses `@Sign/end` for every requested return. Motions still needs a near-only shape, a far-only shape and a final half pass compared through release.

`posed` binds a staged decay share and overlap separately. `bent` passes `keep` and the visit number to a powered sum. The finger and joint passages use the same overlap. Motions still needs the second return and final half pass compared with independently evaluated fading bends.

- satisfied: false

# src/templates/expression/expressive/AutoMovieMotionSign.ts#AutoMovieMotionSign.phrase

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`AutoMovieMotionSign.ts` starts `shown0` from `begin` and each later approach from the preceding `leaves`. Each entry keeps its own `times`, pose, mirroring and face choices. `periodicHand` takes its last visit from the place or finger cycle, or the declared offset when neither repeats. `bent` separates moving channels from held keys by name, keeps unmentioned far channels at their near values and passes powers of `keep` to the compiler. Only the final entry supplies `back`. Each used hand returns once, even after a head-only final sign. For a return duration or instant both hands and the final keys refer to `@Sign/end`. A null return ends the phrase at the final release. `@Sign/toward` binds the optional common target across the eye groups. Each group still observes the moving target at its own times. `@Sign/stood` binds a variable home observation across both hands. `visitAt` counts the key offsets from the corresponding `shown` in each entry.

`AutoMovieMotionSign.test.ts` reads the order, which signs move a hand, `toward`, a sign's `face`, channels carried between signs, the return decay and a single return of each hand. `AutoMovieMotionSign.bodies.test.ts` plays counted and nodding phrases, and `AutoMovieMotionExpressive.manner.test.ts` varies the arrivals and stays of two signs through `checkVaried`.

`AutoMovieMotionSign.bodies.test.ts:97-111` checks the three arrival and departure times and the final return, then compares the root, head and right palm at all seven instants. The phrase case previously passed locally.

Earlier CI passed all 63 cases in the three cited Motions test files. Those results predate the current test changes.

The phrase case in `AutoMovieMotionSign.bodies.test.ts` compares the grouped head and neck against separate performances through two passes. It checks both sides of each quarter-second reversal for zero speed, the order of `shown0`, `leaves0` and `end`, and the return at 2 s. The two Sign files and `AutoMovieMotionExpressive.manner.test.ts` previously passed 68/68 locally.

Independent preferred durations in `grip.home` and the final keys could let a constrained hand lag behind `end` when the last sign used only the head. Motions now references the named finish from each returning channel. The phrase comparisons above predate the change. Both hands, the ending keys and their one-sided rates at a cut still need comparison on the same revision.

The earlier phrase playback predates these bindings. Motions needs a moving target under variation with both eye groups aimed at the same site, independent clocks for successive signs and the final return compared across an interrupted transition.

At a handoff between signs compare each hand’s local displacement and span with the 0.5% limit against its rest span. Compare the full hand turn within 0.5° and the eye axis within 0.5° where twist is open. Check the final release and the number of returns independently of pose accuracy.

`posed` gives each entry its own `@Sign/cycle` name with the entry index. The release reads that period in the outer group and the strokes, finger cycles and keyed bends refer to it through `@Sign/../cycle` with the same index. Motions still needs two distinct drawn periods checked at the release, next approach and return.

`shown` now reads the final entry’s `back` once in the end declaration. The hands and final posture keys use that name. Motions still needs a head-only last entry followed by a named return checked with both hands active earlier.

`posed` assigns indexed `@Sign/keep` and `@Sign/overlap` names. Each entry retains its own draw through the repeated hand and joint declarations. Motions still needs adjacent fading signs with identical laws and separate draws compared at the transition.

- satisfied: false

# src/templates/expression/expressive/AutoMovieMotionSign.ts#AutoMovieMotionSign.point

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`AutoMovieMotionSign.point` puts the authored `arrives` on the first `Gesture.gesture` stroke. The selected palm, thumb tip or index tip aims through `Reach.look` at `@Gesture/stroke0`. The palm also aims its up axis there using the supplied world offset and tolerance. The thumb alone adds a chest placement. `AutoMovieMotionGesture.ts` binds the finger shape to the stroke, ends the aims at `left0` and starts the optional `grip.home` return to the palm held at `stood` or the start. There is no separate eye statement. Without an explicit standing cue, `homeOrigin` refers to `@Gesture/begin` instead of repeating the draw for the held palm. An explicit standing cue has its own `@Gesture/stood` binding.

`AutoMovieMotionSign.test.ts` reads which end each of the four ways aims, how the open palm turns and where the way home goes. `AutoMovieMotionSign.bodies.test.ts` plays all four ways with aim, beat seconds, raised hand and return, and calls `assertJoined` at `stroke0`, `left0` and `end`. `AutoMovieMotionExpressive.manner.test.ts` varies arrival and stay of an `index` point through `checkVaried`.

Earlier CI passed all 63 cases in the three cited Motions test files. Those results predate the current test changes.

The four pointing cases in `AutoMovieMotionSign.bodies.test.ts` now use `assertActJoins` for the right palm. The reader must return `stroke0`, `left0`, then `end` and the reported rates must agree with each side of the path. The two Sign files and `AutoMovieMotionExpressive.manner.test.ts` previously passed 68/68 locally.

Passing `arrives` again to every `Reach.look` allowed an occurrence draw to point the palm before its shape arrived or turn it upright later. Motions now references `stroke0` from both aims. The previous runs do not cover this binding. The two aim arrivals, finger shape, release and incoming rates at a cut still need comparison with a single drawn stroke.

The thumb, open palm and index each use the original hand span for the 0.5% position and size checks. Compare the directed axis within 0.5° when its twist is free. With the additional palm-up aim compare the complete palm orientation, including twist. Both authored aim tolerances still apply.

`homeOrigin` now names the gesture beginning for every default origin. Motions still needs to compare a held palm at a displaced start with a separate original standing pose.

- satisfied: false

# src/templates/expression/expressive/AutoMovieMotionSign.ts#AutoMovieMotionSign.size

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`AutoMovieMotionSign.ts` passes each width to `grip.placeFor` as a sum with factor one half. The two sides share the stroke arrival and use opposite offsets with arm-relative height and depth. `Gesture.gesture` keeps the fingers and palm targets on the same stroke. With `to`, the first hold is zero and the second stroke takes the new width, transition and hold. `back` requests both palms at the positions held at `stood` or the start. A null return leaves the final stroke as the last action. `homeOrigin` supplies the same `@Gesture/stood` binding for a varying standing cue to both returns. If the start itself varies and no cue was given, the returns use `@Gesture/begin`.

`AutoMovieMotionSign.test.ts` reads the half metres, the second size without a rest and that `back: null` leaves no return. `AutoMovieMotionSign.bodies.test.ts` plays both sizes with spacing, beats and return and calls `assertJoined` at its five moments. `AutoMovieMotionExpressive.manner.test.ts` varies the three durations through `checkVaried`.

Earlier CI passed all 63 cases in the three cited Motions test files. Those results predate the current test changes.

`AutoMovieMotionSign.bodies.test.ts` checks the common second of `left0` and `stroke0` and their order in the reader, followed by `stroke1`, `left1` and `end`. `assertActJoins` compares both palms and checks the rates against each side of the path. The two Sign files and `AutoMovieMotionExpressive.manner.test.ts` previously passed 68/68 locally.

The earlier plays predate the shared return observation. Motions needs the held frames, actual palm separation and complete palm rotations through the width change and return. Measure size error against the stated width and use the hand span for a positional comparison at zero width.

Use the reference width’s magnitude for the 0.5% separation limit, with the rest hand span as the size reference at zero width. For each palm separately use 0.5% of the rest hand span for displacement in chest coordinates and 0.5° for full rotation. Matching separation alone can conceal a common sideways shift.

`size` shares the staged width between the palms and gives a changed width its own `@Gesture/sizeTo` binding. Both returns use the first return’s arrival, with the second referring to `@Gesture/returns0/arrival`. Motions still needs both hand positions and return times compared with distinct preferred durations.

- satisfied: false
