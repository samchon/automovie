# src/primitives/pose/AutoMovieMotionPosture.ts#AutoMovieMotionPosture.show

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

States the joint values that are the act, when they are reached, how long they are shown and how they come there; the way of the joints is left to the compiler. Each bend becomes one valued wish from `arrival` for `lasts`, approaching from `begin` unless the author states another approach, and nothing is computed.

`AutoMovieMotionPosture.playing.test.ts` plays arrival, duration and a value beyond a joint's range reported beside the clamped motion. `AutoMovieMotionPosture.playing.test.ts:81-97` varies joint value, arrival and stay and checks the tip at `begin`, `arrival` and `end`. `checkVaried` replays seeds 7 and 19 in fresh sessions and tests two table rows. `AutoMovieMotionPosture.test.ts` reads the declaration of `spread`, `approach`, a zero and an open hold and a machine joint held to the end.

Earlier CI passed all 26 cases in the two cited Motions test files. Those results predate the current test changes.

`AutoMovieMotionPosture.playing.test.ts` compares a hinge requested 0.25° beyond its stop at spreads of 0.1° and 0.5°. On the reacher `assertCoordinateGap` compares the reported miss with the lift at the reported worst time. The relevant cases passed in two earlier selections.

A table or sum that resolves to zero must leave the bend at arrival. `keeping` treated it as an ordinary interval because only a literal zero selected a moment. The earlier spread and overrange results do not prove the same miss or warning for a coincident endpoint.

`keeping` now delegates coincidence for deferred stays to `goalInterval`. `valued` and `measured` keep this window on the coordinate wish. A literal zero remains a moment and a null end stays open. The returned coordinate and named miss at a derived zero have no observed result yet.

The approach is one authored choice for all bends. Spreading it into each goal gives a variable overlap, pace or coordinate delay a separate occurrence address. Motions must retain one binding for each supplied field across those goals.

`show` binds the common approach through `src/internal/statement/sharedApproach.ts` for several bends. The departure, straightness, overlap, peak, passing share, individual coordinate offsets and further movements retain separate names. A lone bend keeps the original approach. Compare the returned joint values at arrival and release with the mapped coordinates on both rigs, and confirm the reported stop gap under a common varied approach. The earlier fixed cases do not cover this branch.

- satisfied: false

# src/primitives/pose/AutoMovieMotionPosture.ts#AutoMovieMotionPosture.play

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

States postures in order with their times, the body, pace, symmetry, tolerance and rank; the run between keys is left to the compiler. Each `key<n>` counts from the one before (the first from `begin`) and `end` follows the last; nothing is computed from the body.

`AutoMovieMotionPosture.playing.test.ts` plays keyed sequences and a run beyond a joint's range. `AutoMovieMotionPosture.playing.test.ts:99-124` varies key values and timing and checks joins at `key0`, `key1` and `end`. `checkVaried` replays seeds 7 and 19 in fresh sessions and tests two table rows. `AutoMovieMotionPosture.test.ts` reads the declaration of the joints that each key names, `symmetry`, `tolerance`, `rank` and an external cue named like a local key.

Earlier CI passed all 26 cases in the two cited Motions test files. Those results predate the current test changes.

`AutoMovieMotionPosture.playing.test.ts` checks a mirrored run through an omitted middle key, both orders of competing ranks and 0.1° and 0.5° angular tolerances. The overrange run checks the reported gap against the returned lift. The relevant cases passed in two earlier selections.

The old key results do not cover the current `comes` rule for a zero-valued deferred key time. Compare key order, held coordinates and the reported overrange gap for the current callers.

- satisfied: false

# src/primitives/pose/AutoMovieMotionPosture.ts#AutoMovieMotionPosture.groove

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

States voices with their keys, pace and ramp, the period and count inside one declared cycle below other statements; what wins over it is left to the compiler. Each voice is one base over the pass, shares become instants between the edges of the pass (`shareOf`) and `end` follows the last pass.

`AutoMovieMotionPosture.playing.test.ts` plays two voices with their own phase and `ramp` at their shares in every pass, a target winning over the groove and a groove beyond range. `AutoMovieMotionPosture.playing.test.ts:193-220` varies size and period and checks the tip at the pass border and the end of the groove. `checkVaried` replays seeds 7 and 19 in fresh sessions and tests two table rows. `AutoMovieMotionPosture.test.ts` reads the declaration of the open seam, mirror, ramp and several voices.

Earlier CI passed all 26 cases in the two cited Motions test files. Those results predate the current test changes.

`AutoMovieMotionPosture.playing.test.ts` checks the opposite hinge on each mirrored pass. At a 0.25° seam both sides agree and are still. A 10° seam is rejected. The out-of-range voice also checks the reported limit. The relevant cases passed in two earlier selections.

`shareOf` used the pass start for zero even with an authored `of`. This dropped the denominator and any finding for a missing or nonpositive total. The mirrored groove checks use ordinary shares and do not cover this loss.

Each key now accepts a deferred numerator and total. `shareOf` leaves division and the positive-total requirement on the `between` node whenever `of` is present. A missing total at the first key must be attributed there. The earlier seam cases establish neither that diagnostic nor changes in the clock under a manner.

Equal unkeyed time laws on separate keys can acquire one draw because the clock reader identifies their common `between` reference by value. The voice needs distinct key inputs within each pass.

`groove` now supplies distinct `clockNumber` names for each key's share and divisor inside a member pass. Existing numbered references, explicit draw keys and table choices stay in place. The seam, mirrored voice and timing cases still need a current comparison of the named pass edges, coordinate rates, per-pass replay and the finding for an invalid total.

- satisfied: false

# src/primitives/pose/AutoMovieMotionPosture.ts#AutoMovieMotionPosture.layOver

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

States what the movement lies on, its law, size, what it follows, its ramp and duration; the overlaying is left to the compiler. It is one declared addition from `begin` to `end` with the authored values, and an absent option stays absent.

`AutoMovieMotionPosture.playing.test.ts` plays a movement over a posture for its time, one that follows a measure and one beyond a joint's range. `AutoMovieMotionPosture.playing.test.ts:272-286` varies size and duration and checks the tip at `begin` and `end` with a ramp. `checkVaried` replays seeds 7 and 19 in fresh sessions and tests two table rows. `AutoMovieMotionPosture.test.ts` reads the declaration of `ramp`, `follows`, the end of the act, a frame target and a keyed law.

`executable/cases/staged/variationCases.test.ts:113-125,409-420` plays a `layOver` of a frame by two sizes and compares how far the body goes.

Earlier CI passed all 38 cases in the three cited Motions test files. Those results predate the current test changes.

`AutoMovieMotionPosture.playing.test.ts` holds the tip against a frame addition with ramps of 0 and 0.1 s. It checks the joins and the full removed share. For an 80° joint addition starting at 40°, the 100° stop removes one quarter. The relevant cases passed in two earlier selections.

`Travel.go` now supplies indexed trail expressions to `layOver`. The earlier single-addition observations do not prove the relative phase, common envelope and clipped motion in that consumer under variable spacing.

- satisfied: false

# src/primitives/pose/AutoMovieMotionPosture.ts#AutoMovieMotionPosture.follow

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

States the couplings of the place, the member of each joint and the duration. `couplings` and `members` pass into the group's `bindings` from `begin` to `end`; the compiler resolves them and reports a joint missing from `members`, and nothing is computed from the bodies.

`AutoMovieMotionPosture.bindings.test.ts` checks bound table couplings, missing members, playback of a coupled follower and an out-of-range coupling. `AutoMovieMotionPosture.playing.test.ts:305-344` varies how long the follower tracks the leader and checks the tip at `end`. `checkVaried` replays seeds 7 and 19 in fresh sessions and tests two table rows.

Earlier CI passed all 22 cases in the two cited Motions test files. Those results predate the current test changes.

`AutoMovieMotionPosture.bindings.test.ts` starts the coupling while both lifts move, follows the next bend and compares the overrange coupling's reported gap with the returned joint. The relevant cases passed in two earlier selections.

The earlier coupling observations do not establish the current finite binding interval when a preferred duration resolves to zero. Check the articulated endpoints, the uncoupled coordinates and the named miss together in the affected consumers.

- satisfied: false
