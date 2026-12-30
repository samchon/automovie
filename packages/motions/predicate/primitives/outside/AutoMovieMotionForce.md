# src/primitives/outside/AutoMovieMotionForce.ts#AutoMovieMotionForce.push

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Declares one force influence with the authored place, axes, force, optional moment and size and duration through the shared `acts` helper; an absent `moment` or `size` stays absent, nothing is computed and the answer of the body is left to the compiler. `begin` and `end` bound the influence, and `end` follows the authored `lasts`.

`AutoMovieMotionForce.test.ts` plays `push` with force and duration on two masses ("a force gives %d kg..."), `moment`, a keyed `size` whose two keys are equal, body-frame `in` axes and `lasts: null`. `AutoMovieMotionForce.manner.test.ts:38-65,146-154` varies size and duration on a 2 kg box. It compares travel to half the final speed times duration and checks both sides of the start and end against rest and the later coasting speed. A force applied to the world reports `unsupported` and the box stays still. The variation case uses `checkVaried` with seeds 7 and 19, independent replays and two table rows.

Earlier CI passed all 22 cases in the two cited Motions test files. Those results predate the current test changes.

`AutoMovieMotionForce.test.ts:289-328` turns the force frame by 90° about Y and raises the scale linearly. A 12 N push on 2 kg gives 6t m/s² along X. Both sides at 0.5, 1 and 1.5 s match the cubic displacement followed by coasting, within 1 mm for the 0.2 m box. The fixed box keeps its exact position and all rates stay zero from the start of the push through release.

In an earlier run, Vitest passed all 28 cases in both Force files. The three failures in the combined run were in the separate Signal and Control tests.

The cited force cases predate the deferred-zero rule on `acts` → `lasts` → `comes`. The force duration, change in momentum and final displacement through the current consumers have no same-revision review.

- satisfied: false

# src/primitives/outside/AutoMovieMotionForce.ts#AutoMovieMotionForce.jolt

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Declares one impulse with the authored place, axes, momentum and optional angular part at the moment `begin`, with `end` at the same moment; nothing is computed.

`AutoMovieMotionForce.test.ts` plays `jolt` with linear impulse on a free box, angular `moment`, body-frame `in` axes and a hanging loose cord. `AutoMovieMotionForce.manner.test.ts:68-92,146-154` varies both the instant and the impulse. It infers momentum from twice the coasting speed of the 2 kg box, then checks zero velocity before the jolt and coasting velocity after it. A world target reports `unsupported` and the box stays still. The variation case uses `checkVaried` with seeds 7 and 19, independent replays and two table rows.

An earlier local run reported 0 instead of 1.95 m/s at the impulse. After the corrections to impulse handling and event recording, the Physics owner reran the varied jolt and line cases. Both previously passed. The jolt passed again. The jolt case checks incoming speed within 0.001 m/s and outgoing speed within 0.005 m/s.

Earlier CI passed all 22 cases in the two cited Motions test files. Those results predate the current test changes.

`AutoMovieMotionForce.test.ts:313-328` delivers the impulse at 0.25 s. At the impulse and at three later times both sides of the fixed box retain the initial position and zero rates. The compiler reports no errors or warnings.

In an earlier run, Vitest passed all 28 cases in both Force files. The three failures in the combined run were in the separate Signal and Control tests.

The impulse and angular impulse measurements above predate the current staging reader. A current run must compare the velocity jump at `begin`, application frame and resulting orientation separately, including the hanging body consumer.

- satisfied: false

# src/primitives/outside/AutoMovieMotionForce.ts#AutoMovieMotionForce.pull

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Declares one tie with the authored ends, what the line runs over, length, stretch, damping, breaking and duration; absent options stay absent and the tension is left to the compiler. `begin` and `end` bound it.

`AutoMovieMotionForce.test.ts` plays `pull` with an inextensible tie, elastic `stretch` damped and undamped, `over` a pulley (the redirected line is taut where the direct one would be slack), `breaks` and finite `lasts`. `AutoMovieMotionForce.manner.test.ts:94-112,156-164` varies length and duration, checks slack, suspended distance and the fall after release, and checks the join at `end`. The fixed posts stay 2 m apart and the short tie reports a 0.5 m miss. The variation case uses `checkVaried` with seeds 7 and 19, independent replays and two table rows.

An earlier local check reported a 5.6 mm rise against a 1 mm allowance. The varied line case passed when the Physics owner repeated it. The assertion at `AutoMovieMotionForce.manner.test.ts:107` allows 0.005 times the line length at each sample. The same owner then repeated the local check with a 0.001 m limit in memory. It passed at the sampled instants. A separate Physics test checked a taut strand to 1 mm throughout its resting spans. The Motions test still samples the hanging interval.

Earlier CI passed all 22 cases in the two cited Motions test files. Those results predate the current test changes.

`AutoMovieMotionForce.test.ts:351-367` checks a half metre of slack under 4 m/s² of gravity. The box falls freely at 0.45 s, rests at 0.55 and 1 s and falls freely again after release. Lines 165-188 check velocity before and after breaking. A local check failed because the expected speed treated 200 N per unit strain as 200 N/m. The 0.5 m line has a stiffness of 400 N/m and reaches 5 N at 12.5 mm extension.

In an earlier run, Vitest passed all 28 cases in both Force files. The three failures in the combined run were in the separate Signal and Control tests.

The earlier redirection and break observations do not establish the tie's lifetime when a deferred duration resolves to zero. The tension, released motion and reported length error at the returned time need a current comparison.

- satisfied: false

# src/primitives/outside/AutoMovieMotionForce.ts#AutoMovieMotionForce.immerse

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Spreads the authored fluid into one `fluid` law with its duration; buoyancy and drag are left to the compiler and nothing is computed. `begin` and `end` bound it.

`AutoMovieMotionForce.test.ts` plays `immerse` with buoyancy at matching density, Gerstner `waves`, a keyed `size` whose two keys are equal, finite `lasts`, a loose cord, and "wind shear, viscosity and a seeded gust each change the leaf's displacement". `AutoMovieMotionForce.manner.test.ts:114-134,166-176` varies wind size and duration. It reads size relative to a reference play, checks positive speed and checks the join at `end`. The separate fluid case checks a `missing` finding and a stationary fixed post. The variation case uses `checkVaried` with seeds 7 and 19, independent replays and two table rows.

Earlier CI passed all 22 cases in the two cited Motions test files. Those results predate the current test changes.

`AutoMovieMotionForce.test.ts:330-349` replays two gust seeds in fresh sessions. Reversing the flow keys increases travel by more than 2 mm at 0.5 s. Each seed repeats both positions exactly and the two seeds differ.

In an earlier run, Vitest passed all 28 cases in both Force files. The three failures in the combined run were in the separate Signal and Control tests.

`AutoMovieMotionForce.test.ts` repeats a sea of eight components for seeds 7 and 19. The box positions repeat exactly in fresh sessions for each seed and differ by more than 1 mm between seeds at one or more of 0.3, 0.6 and 0.9 s. The test previously passed.

In an earlier run, `AutoMovieMotionForce.test.ts` matched four poses exactly for a named pond and a directly stated surface with the same current and waves, at two levels. The current moved the buoy forward and the higher level lifted it farther.

The named and direct surfaces were compared on an earlier revision. The current fluid interval and wave-driven frame, displacement and orientation under a varied level still need full consumer results and independent review.

- satisfied: false

# src/primitives/outside/AutoMovieMotionForce.ts#AutoMovieMotionForce.draw

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Spreads the authored field into one `field` law with its duration; nothing is computed. `begin` and `end` bound it.

`AutoMovieMotionForce.test.ts` plays `draw` with an even field on two masses, and a `central` pull toward an offset `in` frame with finite `lasts` and a keyed `size` whose two keys are equal. `AutoMovieMotionForce.manner.test.ts:38-57,136-142,166-176` varies size and duration of an even field. It checks distance and both sides of the starting and ending velocities along the world z axis. The separate field case checks a `missing` finding and a stationary fixed post. The variation case uses `checkVaried` with seeds 7 and 19, independent replays and two table rows.

Earlier CI passed all 22 cases in the two cited Motions test files. Those results predate the current test changes.

`AutoMovieMotionForce.test.ts:289-311` rotates the field axes by 90° about Y and increases the field linearly from 0 to 6 m/s². Both sides at 0.5, 1 and 1.5 s match the independent X trajectory of t³ followed by coasting at 3 m/s. The 1 mm position limit uses the 0.2 m box width.

In an earlier run, Vitest passed all 28 cases in both Force files. The three failures in the combined run were in the separate Signal and Control tests.

The field cases above predate `comes.exactZero` on the finite branch. A current result must separate the field's active interval from the subsequent free motion and compare the final frame in the stated axes.

- satisfied: false
