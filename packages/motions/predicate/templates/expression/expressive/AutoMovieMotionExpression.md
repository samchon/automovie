# src/templates/expression/expressive/AutoMovieMotionExpression.ts#AutoMovieMotionExpression.show

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The same facial intensity scales the primary and trailing channels. A separate draw per channel or per key would change the face during a hold. Motions must bind one intensity, bind each channel separately and refer the trailing return to `end`. An unresolved axis must still be reported. No current playback establishes the varied envelope or the lagged join.

`Attention.eyes` now shares one live target for the pair. A hold tied to `shown` still asks for both looks at that instant through `Reach.look`. `AutoMovieMotionExpression.bodies.test.ts` must compare the head orientation within 0.5° and the moving landmark within 0.5% of the face extent, with separate exact channel and blink events. Current nested playback remains unverified.

`internal/expression/expressionHelpers.ts` supplies only the selected channels, turns and optional follow to this template. `sum` scales the weights and leaves joint turns separate. `expressionKeys` names the main envelope’s rise, hold and return. The trail offsets its start and peak by `lag`, uses the shared `leaves` and returns after `linger`. A numeric blink offset names `shown`, while an external cue retains its own clock. Motions still needs the combined gaze, lid and delayed channel values at each join.

The face and its trail use keyed postures on the clock of `shown`, `leaves` and `gone`. `Attention.eyes` follows `toward` until `leaves`. `IShow.face` takes a name or the weights, joint turns and follow only. The caller supplies intensity, timing and blinks separately. The staged caller `facialCases.ts#wear` takes those values from the named row.

`AutoMovieMotionExpression.test.ts` reads the declared share, rise, hold, fall, lag, linger, blink begin and eye target. `AutoMovieMotionExpression.bodies.test.ts` plays a custom face and a named one, a follow, blinks and `toward`, and `AutoMovieMotionExpressive.manner.test.ts` varies rise, hold and fall through `checkVaried` (both seeds, fresh replay, two table rows).

Earlier CI passed all 20 cases in the three cited Motions test files. Those results predate the current test changes.

The release-relative blink in `AutoMovieMotionExpression.bodies.test.ts` follows both 0.6 and 0.8 s holds. `assertJoined` compares both sides of the head and cheek sequence at the four named boundaries. An earlier focused run exited successfully without an individual case log. Motions needs the complete current suites to verify these controls.

The nested blink control in `AutoMovieMotionExpression.bodies.test.ts` checks a 0.6 s blink starting at 0.4 s. Its lids reopen at 0.84 s, the gap ends at 1 s and the face keeps its original release at 1.1 s.

`AutoMovieMotionExpressive.manner.test.ts` now pairs the smile channel samples with head pose, coordinate rates and ordered `shown`, `leaves` and `gone` events. The varied envelope and its nested blink still need a matching run.

In `AutoMovieMotionExpressive.manner.test.ts`, the cut catches the smile rising toward `shown`. Its channel rate must agree with the one-sided motion while the other smile completes the original envelope.

- satisfied: false

# src/templates/expression/expressive/AutoMovieMotionExpression.ts#AutoMovieMotionExpression.blink

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Closure, dwell, opening and gap enter both the duration and the cumulative phase shares. A variable input must have one value across all of those references, independent of the other three. Compare both lids against their shared keys with and without an explicit period. Current playback remains unverified.

`Posture.groove` receives one voice containing both lids. The four timing quantities enter the sum as distinct terms, including when two durations match. `AutoMovieMotionExpression.bodies.test.ts` must establish the closed and reopened channel values and rates at each pass boundary. The spatial percentages do not apply to weights or seconds. No size or frame transform is declared. The current two-pass result is unknown.

`pair` names both lid channels. `valuesOf` remaps them before `Posture.groove` reads the keyed voice. Each nonzero key uses a cumulative sum over the same total `of`. An explicit period changes the cycle preference while retaining the proportions. The gap holds the open value. Both lid rates, the dwell and the last gap need playback with the period supplied and omitted.

Composes one `Posture.groove` whose pass has the authored `period` or the sum of closing, shut, opening and gap, with both lids open, shut and open at shares of that pass. Count and seconds are authored, and open and shut are the two ends of the channel.

`AutoMovieMotionExpression.test.ts` reads pass count, seconds and lid values. `AutoMovieMotionExpression.bodies.test.ts` plays blinks after the gap and bounds the change between samples, and `AutoMovieMotionExpressive.manner.test.ts` varies when the blinks begin through `checkVaried` and checks lid closure on both passes.

Earlier CI passed all 20 cases in the three cited Motions test files. Those results predate the current test changes.

The two-pass case checks the order and pass numbers of the four voice events and both lids' values and rates at the common edge. The manner case uses gaps of 0.08 and 0.2 s with varied starts. An earlier focused run exited successfully without an individual case log. That run did not cover a drawn duration. The groove's key shares accept numeric sums only.

The `gap`, `dwell`, `close` and `open` inputs fix the key proportions. The earlier manner test drew only the start. `blink` now passes the authored `period` to the groove clock. The keys still divide the pass by the four original durations. `AutoMovieMotionExpressive.manner.test.ts` changes the period over two blinks, `AutoMovieMotionExpression.bodies.test.ts` doubles it under a fixed face hold and compares a moving cut with the uninterrupted lids. The drawn duration and the cut still need a run.

The varied onset now checks the two sides of `begin` and `end` with `assertActJoins`. The period variation begins at staging time zero, so only `end` has both exterior samples. Neither join check has a verdict with the existing two-pass lid samples.

- satisfied: false

# src/templates/expression/expressive/AutoMovieMotionExpression.ts#AutoMovieMotionExpression.play

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`internal/expression/valuesOf.ts` discarded everything after the second component of a joint key. The entire axis string must reach `Posture.play` so an invalid axis cannot silently select a different joint. A mapped joint and an unresolved axis need a common playback check.

`Posture.play` puts the ordered `key` instants and final alias outside the cuttable `plays` statement. An omitted channel receives no inserted zero. Compare the head’s full turn within 0.5° and any moved landmark within 0.5% of its joint-to-site radius in `AutoMovieMotionExpression.bodies.test.ts`. The smile weights and join rates need their own checks. Current playback is unverified.

`internal/expression/valuesOf.ts` splits a joint key into its part and optional axis and applies `bodyOf.part` only to the part. `keyOf` forwards each `when` in input order, including identical-looking values supplied separately. `Posture.play` owns the resulting base and cut. The remaining control varies one axis on a renamed joint and compares the untouched channels and both one-sided rates at the neighbouring keys.

Returns one `Posture.play` act that maps authored channel and joint names to body coordinates. Keys, pace, values and moments are inputs, and `valuesOf` only translates names.

`AutoMovieMotionExpression.test.ts` checks the keys, their order and that posture symmetry, rank and joint tolerance belong to the played keys only when stated. `AutoMovieMotionExpression.bodies.test.ts` plays continuity across a channel that a posture does not name, and `AutoMovieMotionExpressive.manner.test.ts` varies the postures through `checkVaried`.

Earlier CI passed all 20 cases in the three cited Motions test files. Those results predate the current test changes.

At the intermediate head key, `AutoMovieMotionExpression.bodies.test.ts` requires a positive smile rate from both sides, with pose, rates and events checked by `assertJoined`. An earlier focused Vitest run exited successfully without an individual case log. Motions still needs a passing full suite.

The varied smile and nod case must now pass the `key1` and `key2` joins for the head and all its coordinate rates. The earlier case log cannot establish these new checks under both seeds and both rows.

In `AutoMovieMotionExpressive.manner.test.ts`, the cut halfway to `key1` compares both mouth weight and head rotation with the uncut performance. The other face must still reach its authored smile and nod.

- satisfied: false
