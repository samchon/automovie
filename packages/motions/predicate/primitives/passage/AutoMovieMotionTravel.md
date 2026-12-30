# src/primitives/passage/AutoMovieMotionTravel.ts#AutoMovieMotionTravel.go

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

States the way, attitude, rolling treads, turning rates, keyed joints with their authored `pace` and beating additions. `ramp` is a required input of a beat, marks, rates, keys, paces and wave parameters pass into declarations, and `end` comes from `lasts`, the last mark or the staging's end. A beat is one declared sine of amplitude 1 scaled per joint by its `size`, with each joint's `delay` as a multiple of `trails`. Marks with identical literal yaw, pitch and roll share one attitude key while every station keeps its own position, shift and velocity; this groups unchanged declarations and computes nothing. Parts run from `begin` to `end`, and `rolls` adds one `roll` per tread ending with the act.

`AutoMovieMotionTravel.test.ts` plays `go` with `marks`, `faces`, `tolerance`, `lasts: null`, `turns`, `keys`, `beats` with `trails`, `ahead`, `from` and `to`, "turns and keys select different axes on the same joint", all three axes of a keyed hull, lean under weight, a pinned craft reporting its conflict, and a manner drawing `rate`, `flap`, `size` and `lasts` for the named act alone, replaying both seeds fresh. The 8- and 16-mark control requires 1, N and 1 attitude keys for constant, edited and restored ways and plays both constant cases within 0.5°; the edited case is checked by structure only. `AutoMovieMotionTravel.manner.test.ts` draws `lasts` of two travellers with both seeds, fresh-session replay and two table rows (`internal/test/staging/checkVaried.ts`). The case checks both roots at `begin` and `end` (`AutoMovieMotionTravel.manner.test.ts:32-53`). In an earlier run, the two travellers and follower manner cases (2/2) and the drawn `go` case (1/1) passed a local run that predates later Kinematics changes.

An earlier local run passed four compactness cases, two of public `go` ("Distinguish single travel marks", line 85) and two of the internal `goesWay` ("a level way uses one attitude", line 145), which are not plays of `go`.

The three selected tread timing cases previously passed locally. They do not exercise the failing rolling follower.

Earlier CI ran 38 cases in the two cited Motions test files. 37 passed and 1 failed. The failure was the rolling `follow` case with finite duration, zero delay, bounded hold and a second body kind.

`AutoMovieMotionTravel.test.ts` reads both wings on either side of the 0.2 and 1.8 s beat boundaries inside a two-second act. Both angles are within 0.001° of neutral and both rates within 0.01°/s of rest. The same case checks the phase difference and the first ramp. In an earlier run, Vitest passed all 14 selected cases in the two Travel files, including all three manner cases.

For a single mark, `go` repeats its shift on both path points. An unkeyed draw under `points[0].shift.x` and `points[1].shift.x` can move a body that should stay put. Motions must give the path one shifted reference frame and keep both point displacements zero. The stationary cases above use the origin and cannot detect this drift.

`go` now places the one stationary displacement in `course.in` over the initial held frame. Both point coordinates are zero. For a moving path a deferred time is an exact `markN` instant shared by the point, its keyed attitude and any end derived from it. `leaning.ts` declares the local Y, negative X and Z turns. Only identical literal angles collapse across distinct stations. Velocity components, joint key times and beat limits may stay symbolic. `sharedNumber` names each beat's `trails` once before scaling it by the joint order. The 8- and 16-mark cases check literal compaction and the signed oblique case checks point displacements. Neither proves a stationary drawn shift, independent equal turn draws or a varied trail on this revision.

Within a joint track, `second` gives two identical unkeyed time laws the same moment origin. This can tie independently authored keys. Motions needs indexed time inputs for joint keys alongside the already distinct mark clocks.

`go` now sends the second of each joint key through `src/internal/statement/clockNumber.ts`. The track and key indices distinguish unkeyed draws. A stated key or a simple table keeps its own selection. The key values, axes and pace remain on `keysN`. The marked craft and wing cases still need a current comparison of the final local position, the shortest attitude error including roll, and the joint phase and velocity on both sides of each key.

With a single mark, the `staying` condition selected a keyed attitude even for an explicit `along` or `leans`. This dropped the authored direction rule and its balance option. Motions must pass the selected attitude to the path reader even when the point pair has no translation.

The `attitude` branch now depends on `faces` alone. A keyed stay uses the single stated rotation, an explicit attitude keeps its own keys, and the other two policies retain `axis`, `upright` and the requested `balanced` flag. The compiler owns the behavior and any finding for an undefined travel direction. The earlier single-mark displacement checks do not establish that result or the final full rotation within 0.5°.

A symbolic mark time on the generated `markN` instant has no body to select a manner. The bias appears before path fitting, even when the path itself belongs to a single craft. The act must own this input while every consumer continues to refer to the same named clock.

`go` binds each authored mark time under the Travel label and names the resulting instant. All consumers of that mark share the instant. A staged time can therefore use the travelling body's manner. Timing, position and attitude still need measurement on this revision.

`go` forwarded beat start and stop offsets into nested Posture clocks without distinguishing unkeyed draws. Both offsets can have the same instant and distribution. They need distinct field names so that a body draw for one boundary does not determine the other.

`AutoMovieMotionTravel.go` now labels the two unkeyed beat offsets through `clockNumber` before passing them to `AutoMovieMotionPosture.layOver`. Missing boundaries still use the act boundaries. Checks must compare the observed start and stop for independent body draws, named draws and a second beat on the same body, including fresh replay.

Binding each mark offset to the outer group also moved explicitly keyed draws and table lookups away from the named mark. With the compiler supplying the single participating body to an instant, these values can remain on that clock.

The named mark now uses `clockNumber` for independent unkeyed inputs. Tables and directly keyed draws remain on the instant, where `numberBodyIds` can supply the single body. Playback must compare explicit mark selection and body-wide timing with the position and attitude keys.

- satisfied: false

# src/primitives/passage/AutoMovieMotionTravel.ts#AutoMovieMotionTravel.follow

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

States each member held from `begin` to `end` at an authored offset from a leader, delayed by authored seconds, with held directions and optional rolling treads. The delay is declared as a `delayed` frame and the offset as a shift; a zero delay uses the leader itself. The builder measures no gap and computes no position.

`AutoMovieMotionTravel.test.ts` plays `follow` with finite `lasts`, `later: 0`, a bounded `hold`, a rolling member beside a box, "a fixed follower stays 30 mm aside only when the hold allows it", a follower doing the same as its leader and a fixed follower reporting its finding. `AutoMovieMotionTravel.manner.test.ts:56-84` varies duration and lateral offset. It reads the offset at 0.5 s, tracks the leader with a fixed 0.2 s delay and checks the follower at `end`. `checkVaried` replays seeds 7 and 19 in fresh sessions and tests two table rows. Earlier CI failed "follow supports finite lasts, later: 0, bounded hold, rolling members, a second body kind".

A local run failed it again: the follower's rolling relation missed by 10.7 mm between 0.82 and 1.49 seconds. After a Kinematics correction of the rolling steps, a later filtered run passed it with the compactness cases (5 passed, 30 skipped). Earlier CI without those changes failed it.

Earlier CI ran 38 cases in the two cited Motions test files. 37 passed and 1 failed. The failure was the rolling `follow` case with finite duration, zero delay, bounded hold and a second body kind. The rolling relation missed by 10.707 mm in z near 1.238 s.

`AutoMovieMotionTravel.test.ts` varies the member delay independently over 0.1 and 0.35 s. For a 0.4 m cubic out and back with stationary endpoints it checks the follower at the two midpoints and the reversal. Both sides reach 0.2, 0.4 and 0.2 m with speeds of +0.6, 0 and −0.6 m/s along Z, within 1 mm and 0.01 m/s. In an earlier run, Vitest passed all 14 selected cases in the two Travel files, including all three manner cases. The rolling case that previously failed in CI passed in this selection.

Earlier CI failed the finite rolling follow again. One sample at 1.2 s with a 10 mm positional allowance does not establish the declared 1 mm tracking over the interval or a common release. The same case now checks both offsets and the tread declaration, checks all three active relations through the earlier miss at 1.238 s, compares the axle travel against the wheel radius and reads both sides of the release. Kinematics owns the coupled rolling constraint. The changed test and affected consumers remain unverified.

The pinned follower control formerly accepted a positive distance without comparing it to the leader at the reported instant. The fixed offset case only looked for a number in the error text. Both now use `internal/test/staging/assertRelationGap.ts` to compare each measured miss with the returned frames and the worst one with the error for that member. The fixed follower at 0.53 m cannot meet the exact 0.5 m offset, but the 0.05 m allowance admits it and must give a met answer. These checks await execution.

The ordered `members.flatMap` in `follow` keeps each member's own frame, offset and directions. `src/internal/statement/shifted.ts` retains the offset expressions and `joined.ts` forwards the hold without resolving a position. An omitted hold uses the staging relation defaults. The local `rolling` calls `AutoMovieMotionContact.roll` once per tread with the same start and end references. `roll` declares a surface relation with open turns and no separate driving path. With open duration, both the follow and the treads continue to the staging end. The finite cart case needs the composed chassis and rim attitudes as well as the axle coordinate. A correct axle reading alone cannot detect an incorrectly rotated chassis.

An earlier targeted Vitest run including the finite and fixed followers stopped before a case result. This leaves the rolling result and the reported misses unconfirmed.

The flock caller calculated its own rank delays, scaled route and wing clocks. A numeric-only `IMember.later` forced the caller to evaluate the delay before declaring the delayed frame. The common `levelOf` also inverted the initial orientation locally.

`IMember.later` now accepts the staging number used by the delayed frame. Only a literal zero bypasses that frame. `airCases.flock` shares the five starting positions with the formation and declares the rank delays, distances in body lengths, periods, half-period ramps and phases as sums. `levelOf` carries the world axes from the initial orientation to the moving root. `bodySeen` retains the root's name in the arrival promise.

The foal case checks the identity of the leader and the delay expression before comparing the moving follower with the leader 0.4 s earlier. The rolling case now requires met answers over the entire interval, compares the chassis and wingman headings with the leader and checks the world orientation of the rim against the initial axle angle plus distance divided by the 0.1 m radius. These checks, the flock and the other consumers of `levelOf` still need results on the same revision and independent review.

The manner case retains the first member's 0.2 s delay and varying lateral offset. A second member now varies the delay independently. The test reads its resolved delay from `follows1`, compares three follower positions with the corresponding earlier leader frames, and checks continuity at release. The table expects 0.15 and 0.35 s for the named act and 0.25 s for the other. These additional observations have no run yet.

The open stay checks the 0.4 s delay both as a declared sum and as the resolved delay under the offset. It requires the relation for the full two seconds and checks the three coordinates while waiting and through the last left sample. Listing the staged flock checks references only. The delayed followers and rolling controls need playback on the same revision.

`IAutoMovieStagingRelation.lead` lets the compiler distribute motion between two mobile bodies if no path or support decides precedence. The direct zero-delay branch of `follow` omits this field, so a follower can move its guide. Motions must identify the offset leader as the source of the motion for each member. The moving-cart case gives the guide a path and cannot establish that choice on its own.

`follow` now sets `lead: 1` on the placement relation so the member follows the offset frame. `sharedFrame.ts` names a variable guide once per act. Each member still has its own delay and offset. `rolling` names the support independently for each member and passes it to every tread in order. The finite case checks the chassis, axle and rim through 1.238 s and release. The delayed case reads the leader at the earlier second. A guide without a prescribed path, a varied common surface and a measured miss against the resolved guide still need independent confirmation.

For one follower there is only one reference to the leader. A group binding can let a separate rolling contact supply the leader's manner. Keep a lone leader reference on the relation and share it only across multiple followers.

`follow` keeps one guide on a single relation. Several members reuse a variable guide through `@Travel/leader`, each with a separate `delayed` frame and shift. A single tread reads its own support. More than one uses the same named support for that member. The delayed and rolling cases still need results for a manner selecting only one relation, including the heading, rim displacement and reported hitch error at the same second.

- satisfied: false

# src/primitives/passage/AutoMovieMotionTravel.ts#AutoMovieMotionTravel.tow

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

States one join at the hitch with optional turns and rolling treads over `begin` to `end`; the track of the drawn body follows from rolling, which the compiler solves. The builder assembles one relation and one roll per authored tread and computes no trailer geometry.

`AutoMovieMotionTravel.test.ts` plays `tow` with finite `lasts`, an authored `hold`, a sledge without `rolls`, "a rolling tow releases the cart for a lift", "the hitch turns the sledge unless it can pivot on its guide" and an anchored body reporting its hitch. `AutoMovieMotionTravel.manner.test.ts:86-116` varies duration, checks the tow gap and the join at `end`, and compares the two bodies' x and z velocities there. `checkVaried` replays seeds 7 and 19 in fresh sessions and tests two table rows.

Earlier CI ran 38 cases in the two cited Motions test files. 37 passed and 1 failed. The failure was the rolling `follow` case with finite duration, zero delay, bounded hold and a second body kind.

`AutoMovieMotionTravel.test.ts` joins the hitch at 0.5 s and releases it at 1.5 s as both bodies travel and spin around Z. Both sides of each boundary and samples during and after the tow agree with 0.2 m/s and 30°/s, the expected travel and the expected rotation. In an earlier run, Vitest passed all 14 selected cases in the two Travel files, including all three manner cases.

If several treads share a surface with a drawn offset, the unbound `on` was read once per `roll` act. That lets identical terrain acquire a different height under each wheel. The earlier hitch test has no independent expectation for a varied surface.

`rolling` passes a common `@Travel/ground0` binding to each `Contact.roll` when `on` contains variation. The hitch, tread order and release reference are unchanged. The loaded rotating tow still needs a comparison of each contact against the same surface and the final hitch frame.

A single tread needs only its own relation to select the supporting frame's variation. Assigning it to the whole tow instead can include the body on the other side of the hitch in the draw context.

`rolling` now forwards `on` unchanged to a lone tread. Several treads use one variable frame under `@Travel/ground0`. `joined` still leaves the hitch freedoms and coupling time untouched. The loaded case must compare both the hitch orientation and the displacement of the contact points against the same rotating support in the returned motion.

- satisfied: false
