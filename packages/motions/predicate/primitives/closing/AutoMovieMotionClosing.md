# src/primitives/closing/AutoMovieMotionClosing.ts#AutoMovieMotionClosing.close

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Declares a solid meeting with the authored `depth`, an entry clearance per member, the authored opening bends, one clearance goal per member over the joints in `by`, the optional closed values of `stands`, and the optional parting bends with their `apart` meeting. `lasts: null` drops `parts`. Where each member stops is left to the compiler, and with no member neither meetings nor clearance goals are stated. `act` adds the `begin` moment from `from`, groups and labels the statements and puts `until` on the inner `way` group (`src/internal/statement/act.ts`, `labelled.test.ts`, `packages/kinematics/src/internal/staging-reading/findEntry.labels.test.ts`).

Phases reference events: `open` follows `begin` by `arrives`, `closed` follows `open` by `closes`, `end` follows `closed` by `lasts`, the parting approach starts `begins` before `end` and `apart` ends `solid` after it. Members with equal literal `later` share one interval and one bound while each keeps its own goal (`AutoMovieMotionClosing.ts:155-175`); this groups identical declarations without computing a delay.

`AutoMovieMotionClosing.test.ts` plays sliding jaws on blocks of two widths with a literal `later` of 0 and 0.2, parting with and without `solid` contact behind the end (the interval of `way/apart` is asserted), members too short to reach with `spread` 0.001 and 0.035, a turning-joint member, early cancellation and a drawn `lasts`. Its 8- and 16-member case (lines 53-75) requires at most three bounds and checks clock feasibility with one positive delay. `AutoMovieMotionClosing.stands.test.ts` plays two joints that come to stated closed values and stand open at the end. `AutoMovieMotionClosing.manner.test.ts:42-84` varies the opening, closing and release times. It checks the delayed jaws and calls `assertJoined` on both jaws at `open`, `closed` and `end`. `internal/test/staging/checkVaried.ts:21-61` runs two table rows after fresh replay of seeds 7 and 19 (`checkManner.ts:44-61`). `assertJoined.ts:10-68` checks pose, named instants and active relations. It compares rates away from changes, impacts and relation events for the body, requiring finite rates at those events. `assertJoined.ts:72-100` compares the event sequence across replays without an independent expected order.

Earlier CI passed all 38 cases in the four cited Motions test files. Those results predate the current test changes.

`AutoMovieMotionClosing.test.ts:113-132,184-240` and the manner checks use 0.1 mm, 0.5% of the 20 mm jaw thickness. With delays of 0.1 and 0.4 s, each jaw stops at its own contact at 1.1 and 1.4 s. The test checks both positions and rates on each side and tests penetration at 101 times with depth limits of 0.1 and 1 mm. Lines 260-296 compare the reported 30 mm miss with the jaw stop and the block face. A 35 mm spread admits the same gap that a 1 mm spread rejects. All 31 cases in the three Closing files passed in earlier local checks.

The earlier cases include a literal zero and a positive draw. A `lasts` sum resolving to zero instead made `closes` and `stands` empty intervals. Even a positive hold can end just as a delayed member closes or starts to part. Motions must preserve each member's contact goal at coincidence without turning the `solid` or `apart` meetings into goals.

`keeping` now preserves a deferred zero through the goal interval's coincidence rule. `goalInterval` also retains a wish when a delayed member reaches the opening instant. The solid relations keep their intervals. `sharedNumber` binds a variable depth once for the entry bounds and the two meeting laws. The separate jaw clearances, final held bends and maximum penetration still need observations for tied endpoints and a drawn depth.

For the final jaw assembly, the 20 mm thickness fixes a 0.1 mm position and thickness limit. Check full constrained orientation within 0.5° independently. The solid law's depth and the declared goal spread still govern penetration and contact. They cannot be replaced with a percentage of the block's distance from the origin.

`IClose.IMember.later` and `IClose.IParting.begins` and `solid` accept only literal seconds. A table or a draw cannot vary a member delay or the motion and continued contact during release. Reusing the literal delay map for staged values would also merge distinct requests. A post-release meeting of zero duration would require a positive time interval in `boundStatement`. These controls need separate compiler clocks and the same physical law at a zero release tail.

`AutoMovieMotionClosing.close` now accepts staging numbers for `later`, `begins` and `solid`. Its `delay` declares an exact, nonnegative clock per staged member and for `separated`. Literal delays still share a window. The labelled group binds `begins` once with a positivity requirement for the end bounds and all parting approaches. For a deferred tail the two-sided `apart` law covers the entire interval through `separated`. The later `solid` meeting takes precedence until `end` under `IAutoMovieStagingMeeting`, leaving no extra interval when `separated` coincides with `end`. The literal nonzero tail still starts at `end`. The jaw and grip consumers need independent observations of the effective laws before and after release, timing and penetration for zero and positive tails, separate draws, invalid delays, incompatible clocks, cancellation and replay. No current run proves these controls.

A name for every deferred delay could move a table or explicitly keyed draw from its member instant to the enclosing act. The member and `separated` clocks should keep that direct selection while retaining distinct unkeyed inputs.

`delay` now uses `clockNumber` for the unkeyed fields. Explicit keys and table choices stay on each declared clock. Check the corresponding named selections on the separate jaw bodies and compare them with an act-wide selection.

- satisfied: false

# src/primitives/closing/AutoMovieMotionClosing.ts#AutoMovieMotionClosing.thread

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Declares one frame goal per member on the equal-weight `between` mean of the frames that bound its gap, with the authored `hold` and movable joints; an absent turn is declared open (`OPEN_TURNS`), so no angle is chosen for the author. Which member stands in which gap is the author's list, and the mean is left to the compiler. `act` adds the `begin` moment from `from`, groups and labels the statements and puts `until` on the inner `way` group (`src/internal/statement/act.ts`, `labelled.test.ts`, `packages/kinematics/src/internal/staging-reading/findEntry.labels.test.ts`).

`begin`, `arrival` and `end` are the only phases: each member approaches from `begin` and holds from `arrival` for `lasts`.

`AutoMovieMotionClosing.test.ts` plays a moving gap with `lasts: null`, finite `lasts` and `lasts: 0`, several members at once, a two-joint digit and a gap out of reach reported as missed beside the nearest motion; the gap positions are asserted within 1.001 mm. `AutoMovieMotionClosing.manner.test.ts:87-112` varies arrival and stay and checks the tip in the gap, including joins at `arrival` and `end`. `checkVaried` replays seeds 7 and 19 in fresh sessions and tests two table rows.

Earlier CI passed all 37 cases in the three cited Motions test files. Those results predate the current test changes.

`AutoMovieMotionClosing.test.ts:401-445` compares the largest reported gap with the largest axis error at the unreachable target. The first local comparison failed because it compared one axis with the magnitude of the whole vector. Three unequal offsets with zero mean place the next target at the tip of a level forearm. Both sides of arrival, hold and release match that position within 0.5% of a 0.5 m bar and the full orientation within 0.5°. The 31 cases in the three Closing files passed in earlier local checks.

An arrival tied to `end` through another instant needs a gap wish at that moment. `keeping` selected a moment only for a literal zero, so the otherwise equivalent alias could lose every `gap` wish. The original zero and moving-gap cases do not exercise this distinction.

`keeping` now sends the unresolved release to `goalInterval` and `windowOf` retains the resulting rule on each `gap` goal. The moving frames and their weights remain in `between`. A tie must preserve each distinct member's frame and orientation at arrival. No same-revision result covers that case.

Measure the member against the moving gap in the gap's local frame. Use 0.5% of the member's reference extent for position and 0.5% of its own reference thickness for size. When turns are held, compare the shortest full rotation within 0.5°. The bounded motion and the error named for an unreachable gap require separate comparisons.

- satisfied: false
