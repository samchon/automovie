# src/templates/interaction/handling/AutoMovieMotionFingerActs.ts#AutoMovieMotionFingerActs.text

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The placement hold previously ended at the last tap without a bound requiring it to arrive before the first. A later-listed voice could touch the screen before the supporting wrist arrived. `way/ready` has a lower bound at every placement arrival and an upper bound at every `taps/way/<voice>/contact0`. An empty placement list adds no bound. The compiler resolves the order. The delayed placement case is unverified.

Each `Handling.play` voice retains its own sequence. `returned` starts from `typed` after the last release. In `AutoMovieMotionFingerActs.test.ts`, compare tip positions in the key frame to 0.5% of the key spacing and any constrained rotation to 0.5°. Press intervals and the interrupted return remain unverified.

`Handling.play` receives the original voices in order. The placement goals from `brought` last to `taps/end`, even when a later-listed voice finishes first. `returned` starts the withdrawals from `typed` and gives each its own arrival. Motions still needs to compare the last key release, the supporting pose and both finger rates when just one voice changes duration.

Composes `Handling.play` of the tapping voices with the places brought until the taps end. The last release sets `typed`, which starts every return. The last return or `typed` itself sets `end`.

In the consecutive taps the last voice listed also released last. `AutoMovieMotionPlaying.test.ts` varies just the first hold across a shorter overlapping press and checks which key remains down, when the right finger can return and when it reaches home. `AutoMovieMotionFingerActs.manner.test.ts` checks the joins and key position from entry through release. These cases await execution and review.

The consecutive-key case in `AutoMovieMotionPlaying.test.ts` previously accepted any positive delay and a return after release. It now checks both 0.1 s contacts with and without a 0.5 s pause for one hand and two. It reads the fingertips at entry, midpoint and release against the 20 mm key spacing, checks the joins at all four events and follows the last finger home 0.45 s after `typed`. These changes await playback and review.

`AutoMovieMotionFingerActs.test.ts` plays one and two voices and populated and empty `places` and `returns`, and reads a compiled stance bearing. `AutoMovieMotionFingerActs.manner.test.ts` checks taps and return through `checkVaried` (both seeds, fresh replay, two table rows).

Earlier CI passed all 15 cases in the two cited Motions test files. The current revision remains unverified.

Both pad cases previously passed. `AutoMovieMotionFingerActs.test.ts` checks both sides of the four ordered contact and release events on the tapping arm and held pad. Both stated tap forces previously passed. Motions still needs a full run.

`fingerCases.ts` starts typing at `raises/brought` and returns only thumbs other than the holder’s. The held pad must stay with its hand through the other thumb’s return.

In `AutoMovieMotionFingerActs.manner.test.ts`, the cut catches the index approaching `way/taps/way/index/contact0`. A later tap in that way must be absent while the other fingertip still presses and returns.

- satisfied: false

# src/templates/interaction/handling/AutoMovieMotionFingerActs.ts#AutoMovieMotionFingerActs.turnPage

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The first drive key fixes `lies` at contact and the second uses the independent `angle` at `turned`. A null return aliases the end to `turned`. `AutoMovieMotionFingerActs.test.ts` must compare the hinge within 0.5° and the page edge within 0.5% of its pivot radius. The grip interval remains a separate requirement. Current playback is unverified.

`Contact.drive` reads the hinge’s `lies` at contact and `angle` after `turns` with the supplied pace. The grip covers the drive. `held` and `turned` alias its contact and end. The optional `Reach.bring` starts there and extends the outer stance through its arrival. The unresolved comparison includes the angle and page edge on both sides of release with and without a return.

Composes a `Contact.drive` that takes the edge and turns the hinge from the value at which the leaf lies to its angle, then the optional return from the drive's end. Grip, hinge, both values, times and pace are inputs.

The varied edge distances alone could miss a rate change at release. `AutoMovieMotionFingerActs.manner.test.ts` checks the fingertip and book at acquisition, turn and return on both sides of each event. This change awaits execution and review.

`AutoMovieMotionFingerActs.test.ts` plays `returns` both ways with the `eased` pace. `AutoMovieMotionFingerActs.manner.test.ts` checks edge contact, hinge angle and return through `checkVaried`.

Earlier CI passed all 15 cases in the two cited Motions test files. The current revision remains unverified.

In an earlier run, both page cases with the eased pace passed. The arm and page are checked at grip, turn and return, including the hinge rate on both sides of release.

Until then the act stated one key, so `pace` had no effect. It now states `lies` as the first key. In an earlier run, the early eased pace passed. The `even` one failed: the hinge was up to 0.86 degrees off its course, above the 0.5 degrees that the case allows, and the report answered both keys as met.

After the correction to the pace between keys led by a relation, the Kinematics owner reported that both page paces previously passed in a five-case run. The earlier 0.86° miss remains a regression control at 0.5°. Motions still needs a passing full run.

`fingerCases.ts` specifies a 0.6 s approach, a 0.8 s eased turn and an open rotation at the page edge. A passing free rotation alone cannot establish the driven angle or the edge contact.

In `AutoMovieMotionFingerActs.manner.test.ts`, the interrupted tip is carrying the page from `held` to `turned`. Its incoming edge contact must end at the cut while the second page finishes turning.

- satisfied: false

# src/templates/interaction/handling/AutoMovieMotionFingerActs.ts#AutoMovieMotionFingerActs.countMoney

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`counted` names the release of each individual `Handling.putDown`. Its withdrawal may continue before the next piece starts. Compare the resting point against the receiving support within 0.5% of that piece’s extent and held turns within 0.5°. `AutoMovieMotionFingerActs.manner.test.ts` still needs to establish unchanged earlier counts when only a later duration varies.

`piece0` starts at `begin`. Each later `Handling.putDown` names the preceding piece’s `end`, including its optional withdrawal. A `counted` cue names `leaves`, which can precede that end. Extending a withdrawal must delay the next piece without moving the current count. Motions needs the release order, individual resting sites and hand rates across that gap.

Composes one `Handling.putDown` per piece, each from the previous one's end, with a `counted` moment at each release.

The varied final position alone could hide a discontinuity at set-down. `AutoMovieMotionFingerActs.manner.test.ts` checks the tip and piece at contact, release and return under the same variation. This change awaits execution and review.

`AutoMovieMotionFingerActs.test.ts` checks each counted moment, the chaining of the second piece and the resting places against the authored times. `AutoMovieMotionFingerActs.manner.test.ts` checks placement and return through `checkVaried`.

Earlier CI passed all 15 cases in the two cited Motions test files. The current revision remains unverified.

In an earlier run, the new return check lacked its assertion import. After correction, both counted-piece cases passed. The second approach starts exactly as the first return ends at 1.2 s. `assertActJoins` checks both arms and both pieces on either side. Opening bends and a finite stay passed. Motions still needs a full run.

In `fingerCases.ts` each counted piece starts at its own pickup’s `lifts`. The staged pickup and placement must keep the piece identity across that link in addition to the two-piece timing comparison.

In `AutoMovieMotionFingerActs.manner.test.ts`, the interrupted reach precedes `way/piece0/contact`. The first piece must acquire no later contact from that way while the second count proceeds.

- satisfied: false

# src/templates/interaction/handling/AutoMovieMotionFingerActs.ts#AutoMovieMotionFingerActs.regrasp

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The slide uses the original grip pair in `Contact.slide`, which shares the frames with its path. The exchange instead references `changes/contact` and `changes/parts` separately. In `AutoMovieMotionFingerActs.test.ts` check relative placement to 0.5% of the handle extent and constrained rotation to 0.5°. A matched end pose alone cannot establish the overlap or continuing grip. Current playback remains unverified.

For a slide, `Contact.slide` receives the authored freedoms and path and finishes at `regrasped`. For a change, `Contact.handOver` supplies `contact` for `regrasped` and `parts` for the outer end. The optional `Posture.show` starts at contact and follows the receiving hold, including an open hold. Playback must distinguish continuous sliding from overlapping grips and check the new grip after the former one parts.

Composes a `Contact.slide` that slides the thing, or a `Contact.handOver` between the old and new grip with an optional posture that closes while the new one holds. Grips, way, overlap and durations are authored.

The varied tip distance alone could pass with the old grip still active. `AutoMovieMotionFingerActs.manner.test.ts` checks the old and new relations separately on both sides of acquisition and release and follows the new hold to the end of staging. This change awaits execution and review.

`AutoMovieMotionFingerActs.test.ts` plays slides and grip changes with `closes` null and set and `holds` null and finite. `AutoMovieMotionFingerActs.manner.test.ts` checks the grip handover through `checkVaried`.

A change with `from: null` is not stated in these two files; `SelectiveSetDown.stage` passes one, and `executable/cases/staged/fingerCases.ts:143` authors another.

Earlier CI passed all 15 cases in the two cited Motions test files. The current revision remains unverified.

Both slide-to-grip transfers previously passed. `assertActJoins` compares the arm and load around the start and finish of the overlap and orders these after the slide. Both sources of the initial grip passed. Motions still needs a passing full run.

`fingerCases.ts` starts the slide and the change of hand at `raises/brought`. The latter asks the left hand to take over with 0.2 s of overlap. Both that transfer and the slide must agree with the initial grip.

In `AutoMovieMotionFingerActs.manner.test.ts`, the control transfers the piece from the table to the new grip. The cut before `regrasped` checks the approaching tip and excludes a later grip in the stopped way.

- satisfied: false
