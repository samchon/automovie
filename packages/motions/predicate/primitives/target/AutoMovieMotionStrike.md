# src/primitives/target/AutoMovieMotionStrike.ts#AutoMovieMotionStrike.strike

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

States the striking frame, target, attitude, speed, windup, meeting, bearing and three times; the way, joint timing and reaction are the compiler's. `turn` follows `begin` by `preparation`, `contact` follows `turn` by `delivery` and `end` follows `contact` by `finish`. The turning place is a shift of the target held at the contact moment, the speed a measured rate, and `wound` declares the start offset as a `sum` node (`internal/statement/wound.ts`); nothing is solved, negated or retimed.

`AutoMovieMotionStrike.test.ts`, `AutoMovieMotionStrike.bodies.test.ts`, `AutoMovieMotionStrike.stance.test.ts` and `AutoMovieMotionStrike.boundaries.test.ts` cover both windups, the speed and its finding, the law, cancellation, `hold`, `approach` and several bodies, including planted feet and the transfer from four hooves to three. `AutoMovieMotionStrike.manner.test.ts:59-96` varies preparation, delivery and finish, checks the turning point and target and checks tip joins at `turn`, `contact` and `end`. `checkVaried` replays seeds 7 and 19 in fresh sessions and tests two table rows.

`templates/activity/striking/AutoMovieMotionStriking.test.ts:84-98` plays `root` and `named` of a blow through `blow` (`internal/test/staging/deliveryStand.ts:26-27`, `internal/statement/delivered.ts:39`) and reads that both are met at contact.

Earlier CI ran 77 cases in the six cited Motions test files. 71 passed and 6 failed. Both front-foot strikes, the two-leg strike with the foot 0.4 m ahead, the horse kick, the two speeds of one touch and the intercepted blow failed.

`AutoMovieMotionStrike.manner.test.ts` varies the supported root's advance and a second tip's height at contact. It previously passed. A freely floating base in the first fixture had no support to drive it. In an earlier run, the two-speed and intercepted blows still failed in `AutoMovieMotionStrike.bodies.test.ts`. The two-speed blow exceeded the 720°/s bend limit by 8.019°/s and missed clearance by 2.256 mm. Both cases failed again. At 0.9 s the intercepted blow exceeded the 7200°/s² acceleration limit by 1,191,563°/s² at the bend and 7,575,327°/s² at the lift.

In an earlier run, all five selected cases in `AutoMovieMotionStrike.bodies.test.ts` passed, including the two speeds of one touch and the intercepted blow. Kinematics kept the incoming joint rates when the impact would exceed the drive limit. The earlier collision with the guard now interrupts the final stroke before it can strike the original target again. The separate Handling case failed in that run.

An earlier selection covering both front-foot strikes, both two-leg stances and the horse kick reached the 45 s local cap. No case result was printed.

The 27 earlier passing checks from the pose work combine the five Strike passes above with eight checks of Handling, Shooting, Reach and launch and fourteen Handling and Strike checks. The Handling release passed in the second run. None of the three selections exercised the front-foot or horse cases.

In an earlier run, the strider with no step and the four-legged walker passed. With the front foot 0.4 m ahead, the strider missed the left sole height in `blow/bearing1` by 1.660 mm at 0.624723 s. At 0.644951 s the left lower leg exceeded its 10,800°/s² limit by 49,725.95°/s².

In an earlier run, the comparison varied only the strider's step. The 0 and 0.2 m steps passed. At 0.4 m both soles remained in contact according to the active relations. The knee had only 0.00087° of bend on landing at 0.6 s. During the next 25 ms the distance from the hip to the requested ankle position fell from 0.8400 to 0.8378 m. With two 0.42 m links the latter distance calls for 8.29° of bend. The played knee reached 3.38°.

In an earlier run, `AutoMovieMotionStrike.bodies.test.ts:292-388` checked both active bearings, the sole heights and the change between consecutive mean knee speeds at 12.5 ms intervals. At 0.625 s the left sole was 1.669 mm below ground. The three angles around that instant require at least 17,645°/s² against the 10,800°/s² limit in `internal/test/staging/placeStrider.ts`. The 0 and 0.2 m steps, the four-legged walker, the two speeds and the guard passed.

The landing correction previously passed the three strider cases. Those checks started at landing. In an earlier run, the tests also read both feet between release at 0.3 s and landing at 0.6 s. The left sole sank 7.193 mm in the 0.2 m step and 42.932 mm in the 0.4 m step. The left toe pads sank 61.417 mm in the longer step. A single 50 mm midpoint target left the toe pads below ground and the longer step needed 10.136 ms more than the declared time.

`internal/test/staging/handStrike.ts` now requires a level sole halfway forward and 25 mm above the ground at mid-step. A second goal sets a cubic lower bound throughout the swing, with zero vertical rate at the three keys. The no-step case keeps both bearings and adds neither goal. `AutoMovieMotionStrike.stance.test.ts` checks the goals, timing, supports and original arm windup. `AutoMovieMotionStrike.bodies.test.ts:286-388` samples the heels, soles and toe pads of both feet every 2.5 ms during the swing and checks support on both sides of release and landing. It checks the sole against the lower bound, the midpoint position within 1 mm, and the same landing, knee acceleration and palm target as before. All three strider cases and four declaration cases previously passed.

An earlier separate 0.4 m Human playback reached the 45 s local cap without a case result. Both Human stances and the horse kick still need CI verification.

In an earlier run, the palm fixture added the step to the starting coordinate before declaring the bearing. Its playback check accepted any front bearing and a correct height even if the foot slid. The kick checked the three remaining supports at transfer and contact, leaving their intervening motion and the turning point unchecked. Motions must declare the step as a shift, verify the precise exchanges and check the moving target against its position at contact. The four-hoof load failure belongs to Kinematics. A result for a smaller rig cannot establish the outcome on the original bodies.

The earlier selections passed 43 cases. The stance and boundary declarations, three strider distances, four-legged walker, speed shortfall, two speeds, interruption, cancellation, variation and selected `Striking` consumers previously passed. Five of the 43 test the independent support observations and diagnostics in `internal/test/staging/{supportMargin,readMassHeight,traceBearings}.test.ts`. The step and the height-scaled targets are now staging sums. The foot checks read the active relation names, horizontal and vertical positions, swing attitude, midpoint and toe clearance. The kick checks the turn, backward travel, release and the positions of the standing hooves.

Both moving-pad cases previously failed. `strike` declares the offset from the pad held at the named contact. The pad moved from −0.1 m to 0 m at 1 s or 0.025 m at 1.25 s. The tip missed its turn by 0.100 and 0.125 m respectively against a 0.001 m tolerance. Kinematics must read the future held frame on the moving body. In an earlier run, the Human without a step missed spine to right lower arm clearance by 1.008 mm at 0.851758 s. Angular momentum was undecided near 0.859133 s. The Human with a 0.4 m step reached the local time limit without a result. In a separate run, the horse failed before playback because `buildLeaf` in `geometry/src/internal/part-model/assemblePartModel.ts` read an undefined `leafForms`. The assembly and motion owners received these failures. Both original stances and the horse remain required.

Earlier CI failed both Human stances, the 0.4 m strider and the horse kick. An earlier selection of declaration and observation tests passed 12 cases, including the new self-clearance diagnostic. In a later selection, both moving pads, all three striders and the speed shortfall passed. The small walker failed all four `shifts/way/touch` relations in turnZ by 1.103° at 0.5 s and all three `kick/bearing` relations by 1.130° near 1.187062 s. The requested turns remain held. Kinematics must reconcile the support and orientation constraints. Neither Human nor the real horse was in this selection.

The cubic force and fixed-rate correction checks for the four-hoof descent now exercise the engine in `kinematics/src/internal/mass-movement/writeMassRecords.test.ts` and `boundUnilateralFall.test.ts`. Motions retains the independent tests on observed centre heights and velocities and the six transfer readings of public relation loads. The two packages still need verification together.

The horse case used an extra empty play to supply the target origin. `internal/test/staging/hoofStrike.ts#hindTarget` now takes the initial `leftHind` contact by name and uses world axes, independently of the slope of the shank. `AutoMovieMotionStrike.stance.test.ts` traces it through the turn and arrival for two heights. `AutoMovieMotionStrike.bodies.test.ts` reads the model's rest site through the compiler's affordances product as an independent expectation. The earlier `leafForms` failure occurred during model assembly before any kick was played.

The original small walker places each point foot directly on a shank. Keeping all six directions during the lateral weight shift constrains that shank's attitude too. A second walker adds articulated ankles while retaining point contacts, the original displacement, six held directions, times and load bounds. This comparison remains unverified.

The Human miss occurred during delivery, after the 400 Hz swing checks. Both stances now keep the same sampling interval through contact. The diagnostic reads the spine and arm frames at the reported clearance interval and its worst instant. The earlier time limit on the longer step gives no evidence of a particular pose or clearance defect. Both Human stances and the horse still require playback.

The existing balanced blow uses a fixed delivery time. It cannot establish that moving a course beat also moves the end of a contact, the blow and the return, while the separate bearing lasts through the finish. `AutoMovieMotionStrike.delivery.test.ts` pairs those clocks and reuses `deliveryStand` for the stance. It also asks what happens when a required site is absent or a free body has no initial motion to carry it to the target. These controls await execution.

In `src/internal/statement`, `delivered` sends a bare end to `strike` and a gripped tool to `swing`. The course and the blow start at the enclosing begin. The return starts at the inner end via `finish`. `follows` fixes numeric durations and binds named instants without sampling their times. `standing` keeps the meeting and bearing outside the cancellable way. The place windup uses the target held at contact, while arrival uses the live target. For joint windups `wound` retains the coordinate, turn, contact value, share and peak in each base, in declaration order. No input is sampled to choose a pose.

In an earlier run, Vitest passed the two direct moving-pad cases at 1 and 1.25 s. It stopped before reporting either Human stance, the striders, the horse or the two small walkers. The earlier delivery and stance selection gave no case result. The revised delivery controls combine both course times with a fixed target or moving pad. They distinguish the earlier windup, contact, release of the supported weight, end of the bearing and return to a live offset. A missing site must be refused. With no external forces a stationary striker cannot reach either requested Z position. The report gives separate X, Y and Z answers, so the Z gap alone must agree with each warning and the returned position. These amended cases remain unverified.

Each delivery now requires the resolved interval of each relation. The weight starts falling from rest when the course lets go. Both sides of release and the position and speed 0.125 s later are checked separately from the striker and pad. The bearing must still be active during that fall. The revised deliveries and the independent 0.4 m step, both Human stances, horse kick and small walker controls still require playback.

`IAutoMovieMotionJointWay.begins` requires literal seconds. Motions must allow a deferred lead time and preserve the same start for the first key and the takeover ramp in `wound`. A second gap concerns targets with unkeyed occurrence draws. Reusing a frame object in `back`, `arrives` and `speed` does not bind those statements to one draw. The fixed and moving pad examples do not vary the offset by chance.

`blow` now uses `sharedFrame.ts` to bind the moving end and target separately. The held reference in the turning goal reads the target at `contact`. `placed` uses the live reference for arrival. The optional rate measures the distance along the aligned target's positive Z axis using the same two frames. The speed tolerance is independent of the position and rotation tolerances. `IAutoMovieMotionJointWay.begins` now accepts a staging number. `wound.ts` builds one negative offset from `contact` and uses that instant for the key and ramp. Root and named wishes retain oblique shifts through `settled`. The stationary and moving pad cases in `AutoMovieMotionStrike.delivery.test.ts` must distinguish the turn, hit, release and return. Identical draw laws on different ends still need independent observations. The listed body and contact failures have no superseding run here.

With a joint windup and no requested speed, only the arrival uses the end and target. Unconditionally sharing them moves their manner lookup from that one goal to all bodies in `way`. Motions must retain statement ownership for that branch.

`blow` leaves the two frames on `arrives` when the joints alone prescribe the turn and no speed is requested. A speed or a place windup reuses each frame through a separate binding. The aligned direction stays in target axes. The delivery cases need current readings of tip and target in one local frame and an independent comparison of the rate bound and reported speed deficit.

The `sharedFrame` path searched the whole target and end with `varies` before declaring the windup and speed references. That puts a search into the construction of an otherwise declarative moving target. A frame can state its binding without inspecting the contents of another frame.

`src/internal/statement/sharedFrame.ts` preserves explicit sharing names and leaves simple world, body, mass and base frames unchanged. It gives a compound target a binding directly. `blow` retains the named contact for the held target, so its observation time remains distinct from the windup. Recheck the moving pads and the swing and launch consumers with nested shared offsets and independent end and target draws.

- satisfied: false

# src/primitives/target/AutoMovieMotionStrike.ts#AutoMovieMotionStrike.swing

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Adds the grips and the moment until which the thing is held to the declarations of `strike`, so what holds it and when it lets go are inputs. Each grip becomes one declared join from `begin` to `holds`, the blow and its `turn`, `contact` and `end` are those of `strike`, and nothing is computed.

`AutoMovieMotionStrike.test.ts` plays `holds: null` and finite, `speed: null` and stated, an excavator swinging a held mass, a grip that cannot be kept and "a weighted arm swings a ball forward at the speed reflected from the negative axis" with `bearings`, `balanced` and `speed.reflect`. The finite `holds` case states `hold`, `approach` and a speed. `AutoMovieMotionStrike.manner.test.ts:98-139` varies all three phases. It checks both grips, the target and separation, tip joins and the club's linear and angular velocities on both sides of `turn`, `contact` and `end`. `checkVaried` replays seeds 7 and 19 in fresh sessions and tests two table rows.

Earlier CI passed all 34 cases in the two cited Motions test files. Those results predate the current test changes.

`AutoMovieMotionStrike.manner.test.ts` checks two grips 0.1 m apart at the start, turn, contact and release, all six velocity components across each join and separation afterwards. `AutoMovieMotionStrike.test.ts` compares two approach peaks, the held vertical turn, 0.8 m/s forward speed and all six rates at a release on contact. Both cases previously passed.

The joint windup shares `wound` with `strike`. A drawn lead time must move both the first key and the ramp while the tool remains joined through `holds`. The grip examples above do not prove this for an offset drawn separately from the held tool's contact time.

`swing` keeps the grips in the outer group. `blow` uses a separate binding for the tool frame and the moving target wherever their inputs vary. `wound` can now refer the deferred first key and takeover to the same contact offset. A held tool's tip needs a position check against its own extent as well as a full orientation check when the grip fixes twist. No current result covers these changes.

Several grips copy `holds` into separate relations. A drawn offset on the release can therefore drop one grip early. Bind its operands once in the group that owns the grips and keep the release live when its reference moves.

`swing` gives multiple grips one `@Strike/holds` reference through `sharedMoment` in the outer group. A single grip keeps its own declaration, and `null` still lasts through staging. The tool's moving contact and the release remain separate. Check the two grip endpoints on each side of the cut and the final tip error against 0.5% of the tool extent. A joint-only blow without a speed uses the local arrival frames directly. These paths have no common passing result.

- satisfied: false

# src/primitives/target/AutoMovieMotionStrike.ts#AutoMovieMotionStrike.launch

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

States the thrown frame, its grips until release, windup, release and the speed or place with which it leaves; flight and throwing movement are the compiler's. Grips run from `begin` to `release`, the windup sets out from `begin`, a speed leaving is a goal on velocity at `release` and a place leaving a required goal at `arrival`, counted from `release`; no flight or speed is computed.

`AutoMovieMotionStrike.test.ts` plays throwing to a place with `hold`, a speed with tolerances, a place `windup`, `release`, empty `grips`, "a thrown thing reaches its place by weight alone, balanced %s" with `bearings` and `balanced`, and a throw that cannot be made. `AutoMovieMotionStrike.manner.test.ts:47-56,141-189` varies preparation, delivery, finish and arrival. It checks the parabola, tip joins and ball velocity at `turn`. The varied and fixed launches check grip position and compare the outgoing ball velocity with the incoming tip velocity and the ball's own incoming velocity within 0.01 m/s per component. `internal/test/staging/assertThrown.ts:18-40` adds the velocity from rotation about the far link's origin to its translation. It compares each spin component before and after release within 0.5°/s. For the varied throw, `checkVaried` replays seeds 7 and 19 in fresh sessions and tests two table rows.

`templates/activity/sport/AutoMovieMotionFlying.manner.test.ts:44-59` draws `finish` of a throw through `throwObject` (`AutoMovieMotionThrowing.ts:82-96`) and reads the hold in the turn, the place reached and the return.

An earlier local release check missed by 0.18 m/s. After the fitted rates were corrected, both launch tests previously passed in a ten-case local selection.

Earlier CI passed all 37 cases in the three cited Motions test files. Those results predate the current test changes.

In an earlier run, `AutoMovieMotionStrike.test.ts` matched the linear velocity on both sides of release from `externalGrip` but missed the spin by 65.752°/s. The separate throw in a held attitude passed. The eight-case selection passed the same release check (`AutoMovieMotionStrike.test.ts:497-531`). Both sides must agree with (0, 0.5, 1.5) m/s within 0.1 m/s and (0, 90, 0)°/s within 10°/s. The release passed again.

The release branch uses `wound` with `release` as its origin. The existing flight examples do not establish that an authored lead time from a manner moves the takeover and key together, independently of the later arrival wish.

`launch` binds `thrown` and the release frame separately through `sharedFrame`. With a place windup it offsets the release frame held at the named release and uses the live frame for `leaves`. A joint windup keeps the same offset instant for the first key and ramp. The speed and required destination branches keep their different demands. The release pose now retains `place.along`. The trajectory checks above do not cover an independently varied release frame and joint lead.

A joint-only windup without a release frame uses `thrown` only at the destination or velocity wish. A supplied joint release frame is likewise read only by `leaves`. Binding either single use at group scope can admit a manner from an unrelated grip.

`launch` now shares the release frame only across the place windup and release. It names `thrown` when a release frame is present and leaves the sole departure or destination reference in its owning statement otherwise. The velocity and destination branches still need comparisons against the returned free path, including the release frame's attitude, the projectile's reference size and the named error on a required miss.

- satisfied: false

# src/primitives/target/AutoMovieMotionStrike.ts#AutoMovieMotionStrike.send

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

States the thing and how it leaves what has met it; the needed speed of the striker is the compiler's. It is one goal on velocity at `begin`, or a required goal on place at `end` after `arrives`, with nothing computed.

`AutoMovieMotionStrike.test.ts` plays a speed leaving with and without turning, a place leaving with an open `hold` and `arrives`, and a speed that cannot be given. `AutoMovieMotionStrike.manner.test.ts:191-225` varies flight time, checks the target, reads z velocity before and after launch and after arrival and checks the join at `end`. `checkVaried` replays seeds 7 and 19 in fresh sessions and tests two table rows.

Earlier CI passed all 34 cases in the two cited Motions test files. Those results predate the current test changes.

`AutoMovieMotionStrike.manner.test.ts:215-222` now checks lateral and vertical velocity at takeoff and arrival. `AutoMovieMotionStrike.test.ts:612-641` checks the full outgoing velocity and 120°/s spin vector. Both previously passed.

`AutoMovieMotionStrike.test.ts:643-665` compares zero departure velocity under a fixed hold with the 5 m/s gap on `stuck/way/leavesWith`. Lines 740-760 check the full attitude of a level box and its straight path within 0.3 mm for its 60 mm width. All seven send cases previously passed.

The earlier speed and destination observations do not establish the current `comes` branch for a deferred arrival of zero. The required destination, the velocity-only branch and both sets of findings need results on the same revision.

- satisfied: false

# src/primitives/target/AutoMovieMotionStrike.ts#AutoMovieMotionStrike.outcomes

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Declares the cases, the deadline `latest` as an `after` predicate inside the `met` event and the `outcome` choice at `met`, without a dummy `condition` statement. Branch statements are placed unchanged in their groups, and binding resolves their scope. `met` follows the first touch or `latest`, and `end` is that of the taken case; nothing is computed from a body or a way (`AutoMovieMotionStrike.ts`).

`AutoMovieMotionStrike.test.ts` covers a touched case, a missed case, several cases, tie order when cases touch at once, `after` later than start and a report with only the promised moments. `AutoMovieMotionStrike.boundaries.test.ts` reads that a shared statement in a case and in `otherwise` finds its own `met`, and `AutoMovieMotionYield.test.ts` that equivalent strike conditions are built once. `AutoMovieMotionStrike.manner.test.ts:227-261` varies the chosen branch's arrival, checks the missed touch at 0.6 s and the resulting bend, and checks joins at `met` and `end` for the named performer and at `met` for the other arm. `checkVaried` replays seeds 7 and 19 in fresh sessions and tests two table rows.

Earlier CI passed all 44 cases in the four cited Motions test files. Those results predate the current test changes.

`AutoMovieMotionStrike.test.ts:715-738` verifies that a hit between the start of the search and the deadline starts only the matching branch. The flag begins at rest at −80°, moves toward −110° and stops there 0.5 s later. It checks both sides of these events. The five playback cases previously passed. The boundary check and the two Yield construction cases also passed.

The earlier event observations do not include the current consumers of the chosen statements. Check that the earliest contact, declaration-order tie, deadline and actual branch end remain distinct, including the observable response after a cut.

- satisfied: false
