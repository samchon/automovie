# src/primitives/target/AutoMovieMotionReach.ts#AutoMovieMotionReach.bring

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

States one goal of an end on a target frame, with arrival, stay, bearing of the body, approach, moving coordinates and rank as inputs. Unstated turns stay open and the compiler chooses the joints. An omitted stay or a literal zero asks for the arrival moment. An open stay has no end. For any other stay, `atArrival` declares `atCoincidence: "moment"` on the finite goal interval. The compiler decides whether the end and arrival coincide, including through aliases and derived zero durations. The original clock bounds remain in `meets`. Neither the bearings nor the stance bases take the option. This branch and its callers still need same-revision playback and independent review.

`AutoMovieMotionReach.test.ts` and `AutoMovieMotionReach.bodies.test.ts` play arrival, stay, following, cancellation, several bodies, `by`, `rank` and `approach`, and `AutoMovieMotionReach.standing.test.ts` a root wish that is missed and told. `AutoMovieMotionReach.manner.test.ts:43-59` varies arrival and stay, checks the target and checks tip joins at `begin`, `arrival` and `end`. `checkVaried` replays seeds 7 and 19 in fresh sessions and tests two table rows.

Earlier CI passed all 56 cases in the four cited Motions test files. Those results predate the current test changes.

`AutoMovieMotionReach.test.ts` releases the tip after a half-second stay on a box travelling at 0.2 m/s. At 1.5 s the tip reaches (0.1, 0.85, 0.6) m within 1 mm. Its two one-sided velocity estimates agree with the box to 0.01 m/s in vector norm. The moving stay and release previously passed.

Earlier CI failed all four parcel consumers in `internal/test/staging/compileActs.test.ts`. The tests expected one clearance lookup per body. `compiler/src/internal/staging-compilation/registerPasses.ts` reuses a prepared shape for equal rig keys in one assembly, retaining each occurrence for the join. The tests now count distinct preparations. Each play now checks every parcel's id, half extents and placement as well as the exact arrival and the returned gap for `bring/way/arrives` at rest. At 0.25 m/s the goal must be met. The available log names the failed cases without their assertion values. The changed counts and all four consumer results require confirmation.

The path from `bring` through `src/internal/statement/meets.ts`, `goalInterval.ts` and `wished.ts` preserves the end and the live target, the approach override, directions, coordinate list and rank. An absent or zero stay gives a moment. A positive stay gives an interval and `null` leaves its end open. `borne` keeps bearings and balance outside the cancellable group. `stood` declares pose keys relative to arrival and keeps the order of named and free goals. The return from a blow goes through `returned.ts` and `brought.ts`, which leave bearings to the enclosing act. The two finite stays now check the three requested translation axes over the complete interval as well as the release velocity. In the parcel controls each occurrence must retain its own placement even when equal shapes share a preparation.

An earlier targeted Vitest run including the moving stay and the four parcel cases stopped before any case result. The current consumer checks have no passing result from that run.

The staged callers evaluated inputs before declaring them. The rifle case used trigonometry to place the wrist, the quiet-eye case combined target coordinates and times, and the carry cases reconstructed the walking distance and release clock separately from the footfalls.

`rifleCases.carried` places the wrist in the pitched frame of the butt. It uses the same shoulder reference as the mark. `archeryCases.keepsBow` declares the low grip in body lengths above the ground. Both declare the site axes with `squareTo`. `gazeCases.aims` uses one offset target for eyes and hand and counts the gaze lead back from the hand's begin.

`borneCases` passes the last step to `passengerLanding`. The passenger faces the bearer, so one staging sum scales that step by −1 for the root target and all four contacts in `feetAfterCarry`. Without a walk the passenger returns to the initial places. The carry continues 0.1 s beyond the walk, the hanging posture uses the carry's arrival and end, and the grip lasts until landing. The new bearings and the subsequent 0.8 s of standing both count from `lands/arrival`. The open stays in the drag and `helpCases.carried` end with the staging, whose final moment follows the actual end of the drag, pats or sway. The revised callers, moving stays and parcel controls still need results on the same revision and independent review.

The competing targets checked the winner only at the middle of the stay. That leaves the other target's missed axis, its warning and the time covered by both wishes unaccounted for. A moving target held until the end also needs its declared open interval and all three returned position answers checked.

The rank test now compares both target frames and ranks and requires the two wishes over 0.8 to 1.1 s. At the worst X miss it compares the returned tip with the stronger target and the distance to the weaker target with the named warning. The other two coordinates coincide. The open stay checks through 2 s, while the omitted stay checks a single arrival and cancellation through the inner group. Listing the staged carry and help cases checks names and declarations only. Playback of the revised Reach, parcel and delivery controls remains outstanding.

`leading` selects the stance interval before clocks resolve. A zero arrival expressed by an alias can therefore leave an empty approach for the joint base where a literal zero uses the stay. The finite goal rule in `atArrival` applies only to the end of the stay. Motions needs a public base interval that can use the stay when the approach endpoints coincide. The existing arrival-alias cases exercise the goal with an empty stance.

`leading.ts` now declares `during.atCoincidence.to` for a reference or deferred arrival. `stood.ts` passes that interval to `based.ts` and sets `omitAtArrival` on the approach of the root and named poses in `posed.ts` and `settled.ts`. Thus the compiler can extend the base through the stay and omit an empty approach. The joint keys still count back from arrival. `atArrival` uses `goalInterval.ts` for the target independently of that base. Bearing intervals and free wishes keep their own clocks. A directional `place.along` translates the stance reference without fixing an unstated axis. The named and derived zero cases, the moving parcel cases and the full stance path lack a common passing result.

`based` now retains the named arrival and uses `clockNumber` for distinct unkeyed offsets within a joint track. `stood` and `posed` keep the same contact and stance clocks. Compare the end in target axes separately from the torso in carrier axes. A missed stance or a cut must still be attributed to its own statement.

`stood` compared only instant ids when deciding to omit an approach. A different offset or pass can select a different time on that id. Different ids can also denote one instant. The decision belongs to the compiler's time bindings.

`stood` forwards the complete departure to `posed`. The emitted `omitAtArrival` asks the compiler to omit an approach when its resolved endpoints coincide. Distinct passes and offsets on a single name and coincident endpoints under different names remain to be exercised.

- satisfied: false

# src/primitives/target/AutoMovieMotionReach.ts#AutoMovieMotionReach.through

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

States targets in order, each with its arrival and pose; the way, overlaps and joint turns are left to the compiler. Each `arrival<n>` counts from the one before; the first goal begins at `begin` and later ones at their authored `approach.from`, or earlier where none is stated, and `end` follows the last arrival. Nothing is computed from a body or a way.

`AutoMovieMotionReach.test.ts` plays multi-target pass-through, `approach`, `hold`, `by`, `rank`, the stance joints of a place and an unreachable target. `AutoMovieMotionReach.manner.test.ts:61-88` varies both arrival times and checks both targets and joins. `checkVaried` replays seeds 7 and 19 in fresh sessions and tests two table rows.

Earlier CI passed all 34 cases in the two cited Motions test files. Those results predate the current test changes.

`AutoMovieMotionReach.manner.test.ts` bounds the one-sided speeds at the first target above 0.05 m/s over 1 ms on each side. That case and the three-target passage previously passed. In an earlier run, the unreachable case in `AutoMovieMotionReach.test.ts` passed the comparison between the named miss and the actual Z shortfall within 1 mm.

Each target keeps its own stance. The path `through` → `posed` → `settled` lost the directional component of a placement, so a shifted intermediate stance could be wrong even with all tip positions met. The previous through-speed result does not establish the stance.

`settled` now uses an offset of the reference frame for `place.along`. The arrival clock still comes from the preceding target, and each joint key keeps its own signed offset from that arrival through `based`. The ordered three-target case still needs an independent position and orientation comparison for the displaced stance and a deferred key time.

A later approach with a drawn offset can start the end, root and named frames at different times. The same reference reaches separate statements in `wished` and `posed`. Motions must bind its numeric inputs once for that target while retaining the first departure and all unstated starts.

A stance with no root or named frames consumes no departure. In this branch a single goal must retain its own manner selection.

`through` in `src/primitives/target/AutoMovieMotionReach.ts` now calls `src/internal/statement/sharedMoment.ts` for a later explicit departure consumed by both the end and a body placement. Each offset, nested endpoint, share and divisor has its own name under `@Reach/fromN`. With no placement the reference stays in the goal. With no departure the compiler chooses the overlap. The ordered target cases still need a current comparison of end and stance departure, the final displacement within 0.5% of the reference link extent and the full held attitude within 0.5°.

The first target could override its departure through `approach.from` while the associated pose still used the act's start. That left the end and the stance on different clocks. A first explicit departure needs the same treatment as a later explicit one.

The first explicit `approach.from` now uses the same shared moment as later departures when a stance accompanies the reach. The stance starts from that departure and defaults to the act start only when no departure is supplied. Coincidence is resolved by the compiler. Playback still needs to compare each stance and end at the authored times.

- satisfied: false

# src/primitives/target/AutoMovieMotionReach.ts#AutoMovieMotionReach.repeat

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

States places and touches by shares of a pass with period and count as inputs, inside one declared cycle; the ways between places are the compiler's. Shares become cycle instants, a `sets` share names the instant at which the end leaves in the preceding pass (`later: -1`), which is the begin of the act in the first pass, and `end` follows the last pass; nothing is solved or retimed.

`AutoMovieMotionReach.test.ts` plays cyclic places and touches across passes, `approach`, `hold`, `by`, `rank`, an unreachable place and "the next lift sets out from the previous release while a touch starts from this pass", which states `comes`, `of` of a touch and a numeric `sets` of a place. `AutoMovieMotionReach.manner.test.ts:90-115` varies the period, checks both visits and checks the tip at the pass border and cycle end. `checkVaried` replays seeds 7 and 19 in fresh sessions and tests two table rows.

Earlier CI passed all 34 cases in the two cited Motions test files. Those results predate the current test changes.

`AutoMovieMotionReach.test.ts` checks the tip at both ends of two touches and compares one-sided X velocities to 0.05 m/s. With a prescribed straight path the test previously passed.

In an earlier run, the coasting marker missed `tap/way/pass/touch0` by 19.99996 mm at 0.4 s. Both the coasting and prescribed markers passed in the eight-case selection. `AutoMovieMotionReach.test.ts:466-497` checks each touch and release within 1 mm and both one-sided velocities within 0.01 m/s of 0.05 m/s. The marker has no collision solids. Both versions passed again.

The `of` on a touch covers `from`, `to` and `comes`. With `from` or `comes` equal to zero, `shareOf` discarded the total on that endpoint. The compiler then had no operand to check there. The moving marker and release cases above do not require a finding on that operand.

`shareOf.ts` now retains both operands of `between` when a total is supplied. `touchesOf.ts` passes references through and declares numeric expressions relative to the pass. The previous departure uses `later: -1` and remains independent of `of`. Explicit ends of place wishes use `goalInterval.ts` so a tied release can keep the visit. The contact itself still needs a real interval. No current result covers a zero numerator with a missing total or changes of the draw across passes.

Two separate equal unkeyed laws for arrival and release can become one clock in the same goal. `readMoment` uses the reference as the draw origin. Motions must distinguish the two authored shares and keep a single contact total for all its uses in each pass.

`clockNumber.ts` distinguishes an unkeyed visit start from a separately authored end even when the laws match. `touchesOf.ts` passes one `of` binding per contact and member pass to `shareOf.ts` for every numeric boundary, including `comes`. An explicit reference retains its own endpoints and `sets` remains on the preceding pass with its own scale. `IAutoMovieNumberShared.pass` leaves the next pass independent. The moving marker and contact cases still need observed times, separate seed replays and the returned site gap at the reported miss.

A previous-pass departure is declared as a separate instant. Reading a variable `sets` on that bodyless instant can lose the member's table selection. The clock needs the member's binding before the next pass refers back to it. A current-pass `comes` still overrides `sets`.

`placeSets` binds each set under the Reach label in its own pass. `touchesOf` refers back one pass for a preceding set and retains the beginning fallback for the first pass. An explicit approach takes precedence. A preceding set is already a pass share and does not take the contact divisor a second time. The staged sequence, aliases and replay remain unverified.

`touchesOf` allowed numeric `from` and `comes` shares to overflow into another pass like `to`, concealing out-of-pass requests. In addition, a place used a named draw for its arrival only when it had an `until`. Adding a hold could thus change the draw identifying the original arrival.

`AutoMovieMotionReach.repeat` now names a variable place arrival through `clockNumber` regardless of the presence of `until`. In `src/internal/statement/touchesOf.ts`, numeric `from` and `comes` use `shareOf` without `passed`. Only `to` requests cycle overflow. The Juggling pattern and ToolUse repetitions still need playback with staged totals, a held and unheld arrival, and an invalid start that must be reported.

- satisfied: false

# src/primitives/target/AutoMovieMotionReach.ts#AutoMovieMotionReach.look

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

States the pointing frame and axis, target, allowed miss, times, approach, moving coordinates and rank. The compiler turns the body. The miss is the declared `within` of an angle measure toward an `aimed` frame, and the builder computes no direction. `arrival` counts from `begin`. As in `bring`, only a finite interval opts into the compiler's moment rule for coincident endpoints through `atArrival`. A literal zero stays a moment and an open interval stays open. The results below predate this option and do not verify it.

`AutoMovieMotionReach.test.ts` plays moving target tracking, `within`, `lasts`, `rank`, `approach`, `by` and "a planar look reports an unreachable sideways direction". `AutoMovieMotionReach.manner.test.ts:117-138` varies `arrives`, `lasts` and `within`. It reads angular error at arrival, bounds it during tracking and checks joins at `arrival` and `end`. `checkVaried` replays seeds 7 and 19 in fresh sessions and tests two table rows.

Earlier CI passed all 34 cases in the two cited Motions test files. Those results predate the current test changes.

`AutoMovieMotionReach.test.ts` passes the target across the forward ray at 0.4 m/s with a 2 m offset. Both yaw rates at the crossing match 0.2 rad/s within 0.5°/s. For the unreachable sideways target the reported miss matches the measured pointing error beyond the 2° cone within 0.5°. Both cases and the varied tracking case previously passed.

The earlier passing cases did not include the finite coincidence rule. `AutoMovieMotionReach.test.ts` now pairs `points` with `arrives` for literal zero, an arrival alias, a sum resolving to zero and a later alias. `windowOf` forwards the interval to the angle goal. This requires a single pointing answer at the coincident time and tracking through the later end. Same-revision playback and review remain outstanding.

The source of the angle and the origin of its `aimed` frame now use `sharedFrame.ts` with one `@Reach/frame` binding for a variable frame. The target stays live. The moving-ray result above uses a fixed origin and cannot establish identity under a drawn offset. Only the direction is constrained, so a twist about the ray is free.

`varies` stops at an already shared inner frame, so a nested binding retains its explicit owner. Verify the origin against its local feature extent and the viewing direction against the moving ray. A direction error within 0.5° cannot establish a separately constrained target displacement, and the authored `within` limit remains independent.

- satisfied: false

# src/primitives/target/AutoMovieMotionReach.ts#AutoMovieMotionReach.apart

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

States two body sets, the margin, which side yields and how long; the ways around are the compiler's. It is one `meeting` of law `clear` from `begin` to `end` with the authored values, an absent `yields` stays absent and no distance is computed.

`AutoMovieMotionReach.test.ts` plays `yields: "a"` and `yields: "b"`, an open duration, a target given up to keep the margin and "an impossible initial margin names its own clearance when neither side is preferred" with `yields` absent. `AutoMovieMotionReach.manner.test.ts:140-166` varies duration, samples the gap along the way, checks the target and checks the tip at `end`. `checkVaried` replays seeds 7 and 19 in fresh sessions and tests two table rows.

Earlier CI passed all 34 cases in the two cited Motions test files. Those results predate the current test changes.

`AutoMovieMotionReach.test.ts` checks two boxes with 0.2 m sides passing 0.31 m apart in Z. The reported minimum during X overlap equals 0.11 m within 1 mm. Speeds remain ±1 m/s on both sides of activation at 0.2 s and at 0.5 and 0.6 s. The minimum, the impossible starting margin and the varied detour previously passed.

The earlier crossing result covers a fixed margin. `lasts` now routes deferred zero through `comes.exactZero`. The clearance window, the named finding and the returned separation for a tied end need a current consumer result.

- satisfied: false
