# src/templates/interaction/handling/AutoMovieMotionSelectiveSetDown.ts#AutoMovieMotionSelectiveSetDown.stage

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`AutoMovieMotionSelectiveSetDown.ts` chains `Handling.pickUp`, `FingerActs.regrasp`, the second `pickUp` and `Handling.putDown` by child end references. The first grip lasts to `stows/end` and the second through `sets/leaves`. If the set-down opens members with no separate parting, `Closing.close` binds their approach and closure to the second contact and lift and holds them until `sets/contact`. Otherwise the pickup keeps its own closure. `settled` and `leaves` alias the set-down beats. The parent declares the return duration once and the child return targets `end`, preserving the planned finish at a cut. The assembly reads `opens`, `closes` and the return placement once. The same placement supplies the parent’s timing and the child’s target. With no return, `end` coincides with `leaves`.

`AutoMovieMotionSelectiveSetDown.test.ts` plays unstated and stated stances and `closes` and `holds` in both forms. `AutoMovieMotionSelectiveSetDown.manner.test.ts` checks stowing and set-down through `checkVaried` (both seeds, fresh replay, two table rows).

Earlier CI passed all 3 cases in the two cited Motions test files. Those results predate the current test changes.

In the earlier run, the jaw opened to 0.039046 m instead of 0.1 m. The second pickup kept its closing constraint through the opening. When `sets.opens` supplies the opening and the closing has no parting of its own, `stage` now calls `Closing.close` from the second pickup through contact at 4.9 s. Its grip lasts through release at 5 s. The test checks both instants, the jaw opening, the load at rest on each side, the tip back at 5.4 s and support through 5.45 s. All four cases passed in a later run.

The earlier cut exposed a second error. When the return was called off at 5.2 s its cancelled arrival lost the outer `end`. The public end now carries the authored return delay from `leaves` and the return references it. The 0.48 m arm's retreat stops short while its planned finish stays at 5.4 s. The case with its own parting opens over the last 0.1 s of the grip. A later run passed all six selective set-down cases, including the varied times and the holder with 0.45 m bars.

The earlier six plays predate this assembly and the changed closing declarations. Motions needs the two objects’ poses and distinct release events with and without an opening or a separate parting, including a cut during the return.

Measure each object in its own holder or landing frame using that object’s undeformed width for the 0.5% displacement and size limits. Compare its shortest orientation change against the reference within 0.5°, including twist. Check retained grip, selected grip and set-down order separately, since exchanging the two objects can preserve their dimensions.

`stage` now chooses the zero return duration only for `returns: null`. A supplied placement’s `arrives` goes straight to `comes` and its target uses the same planned end. Motions still needs an unresolved arrival compared with a missing return through cancellation.

- satisfied: false
