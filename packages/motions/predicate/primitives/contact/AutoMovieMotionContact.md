# src/primitives/contact/AutoMovieMotionContact.ts#AutoMovieMotionContact.hold

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

States that frame `a` meets frame `b` at `contact` and stays for `lasts`, with the authored turns, slides, lead, load, friction, tolerance, stance and bearings. Which side gives way and every unnamed joint stay open. The call path (`act`, `meets`, `approached`, `borne`, `joined`, `leading`, `stood`) only assembles instants, relations and goals. `approached` adds the approach from `begin`, with `over: 0` unless the author states one, so the start of the meeting is referenced and derived from no body.

Phases are `begin`, `contact` (after `arrives`) and `end` (after `lasts`); the relation runs from `contact` to `end`, and the stance either leads to `contact` or holds from it.

`AutoMovieMotionContact.test.ts` plays `arrives` and its absence, `lead`, an instant-ended hold, `until`, a frame beyond reach and `stance.joints` at two turns, reading the joint value and the contact; its declaration case reads `load`, `friction`, `tolerance`, `lead`, `begin`, `end`, `closes`, `cord` and `except`. `AutoMovieMotionContact.manner.test.ts:46-52,80-89` varies `arrives` and `lasts` and checks the tip at the held place and both joins at `contact` and `end`. `checkVaried` replays seeds 7 and 19 in fresh sessions and tests two table rows.

Earlier CI passed all 47 cases in the two cited Motions test files. Those results predate the current test changes.

`AutoMovieMotionContact.test.ts` checks exclusion by moving the tip away and back and counting active relations. Two loose holds close in 0.2 and 0.4 s. A fixed grip stays 0.525 m along the cord as the tip swings. The sliding grip moves to 0.49 m and its location is checked from the returned vertices at five times. The report formerly measured the tip and missed by 217 mm. The grip now uses the same material distance as the solver. All five cases passed twice in earlier checks. The varied stance in `AutoMovieMotionContact.manner.test.ts` also passed. The Kinematics tests of sliding through a bend in either direction and stopping outside either end also passed.

The contact preserves the two sites but `settled` ignored the optional `place.along` in the supporting pose. A stance with a held X position and an additional diagonal shift would keep the old X. Motions must shift the reference frame of that wish while preserving the original join.

`leading` now declares the stay as the base interval at a coincident arrival, and `stood` marks the associated root and named approaches for omission at that instant. `settled` shifts the pose reference while keeping the authored axis freedoms. The relation still starts at `contact`. Verification needs the stance and the held frames separately for a deferred zero.

The stance path through `stood` and `based` now indexes independent unkeyed key offsets. Check the end relative to the target and the stance relative to its own carrier. A correct hand position alone cannot prove the carrier translation or the twist of a held wrist. Measure each final error from the corresponding reference geometry.

- satisfied: false

# src/primitives/contact/AutoMovieMotionContact.ts#AutoMovieMotionContact.rest

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Declares `hold` with `b` turned to face `a` (`facing`), so two sites rest normal to normal. The only addition is that fixed half-turn, a site convention independent of any body. Phases and references are those of `hold`.

`AutoMovieMotionContact.test.ts` plays a stance base of joints at two turns, a falling cube landing with a stated speed and a site beyond reach, and its declaration case reads the join options. `AutoMovieMotionContact.manner.test.ts:46-52,91-99` varies `arrives` and `lasts` and checks the tip on the table and both joins at `contact` and `end`. `checkVaried` replays seeds 7 and 19 in fresh sessions and tests two table rows.

Earlier CI passed all 47 cases in the two cited Motions test files. Those results predate the current test changes.

`AutoMovieMotionContact.test.ts` turns both bodies by a quarter turn. At the start, middle and end the two sites meet at x = −0.3 m within 0.4 mm and their local normals point in opposite world X directions within 0.5°. This and the varied joins previously passed. In an earlier run, the unreachable rest also passed the comparison of the largest reported separation with the returned tip at the worst time.

`rest` reverses the second site's normal before calling `hold`. Its stance uses the same `settled` projection, which dropped an oblique offset from the pose. The surface-normal examples do not exercise an offset stance relative to a turning support.

The call to `hold` now preserves the stance's directional term through `shifted` in `settled`. `leading` and `stood` handle an immediate mounting clock without changing the normal reversal. A current result must establish both the facing sites and the independent displaced stance.

`facing` turns the second site around local Z before `hold` assembles the relation. Compare the opposed normals and, where constrained, the tangent and twist as well. Read the resting gap in the first site frame and check that changing a stance key affects only the authored limb.

- satisfied: false

# src/primitives/contact/AutoMovieMotionContact.ts#AutoMovieMotionContact.bear

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Declares that each listed pair of sites meets face to face over one interval, that the listed bodies stay balanced, and the pose wished at `contact`; everything else stays open. Ends, balanced bodies and pose are inputs; the shared `supported` helper maps each end to one relation and computes no support, weight or joint value. `begin`, `contact` and `end` are the phases.

`AutoMovieMotionContact.test.ts` plays a cube on a table, `root` and `joints` poses, a walker on four legs, a machine, a root beyond what standing feet can follow and a seat on a translating and turning deck; its declaration cases read the join options of an end and a `named` pose, and "Share equivalent join and stance emission across Contact and Passage" compares the emission with `ride`. `AutoMovieMotionContact.arms.test.ts` plays `free` goals, and `AutoMovieMotionContact.manner.test.ts:101-122` varies arrival and stay, checks table height, observes turns of 8 and -8 degrees and checks the first bearing at `contact` and `end`. `checkVaried` replays seeds 7 and 19 in fresh sessions and tests two table rows.

Earlier CI passed all 52 cases in the three cited Motions test files. Those results predate the current test changes.

`AutoMovieMotionContact.manner.test.ts` checks the 8° and −8° postures while the bearings overlap for 0.05 s. It checks the tip at table height and the join at the second contact. The case previously passed.

`supported` passes the pose through `stood` after declaring the joins and the carrier. `settled` lost a directional displacement of the carried root. Motions must keep that displacement in the authored axes without shifting the bearing sites.

`supported` forwards the joins and carrier path independently of the conditional base interval. `stood` propagates the immediate-arrival rule to the pose, and `settled` keeps the directional offset in the carrier axes. The carrier and the supported frame still need comparison at contact and release under a varied mounting time.

`supported` shares one named contact and release across the ordered joins and the balance measure. A new base-key offset must preserve that schedule. At the returned worst instant compare each bearing site with its own support and the reported gap, then compare the body frame and size separately against the undeformed rig.

- satisfied: false

# src/primitives/contact/AutoMovieMotionContact.ts#AutoMovieMotionContact.handOver

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Declares the giver and receiver contacts, their authored overlap and the optional `place` goal with its `hold` directions and `tolerance`. Holders, times and place are inputs; `contact`, `parts` and `end` are ordered by `arrives`, `overlap` and `lasts`, so the giver's relation ends at `parts` and the receiver's begins at `contact`, and no trajectory is computed (`AutoMovieMotionContact.ts:168-195`, `internal/statement/placed.ts`).

`AutoMovieMotionContact.test.ts`, `AutoMovieMotionContact.arms.test.ts` and `AutoMovieMotionContact.bodies.test.ts` observe a gapless pass between arms and between hooks, `giver: null`, `place: null`, finite `lasts`, `overlap: 0`, release when `until` calls the act off and a receiver out of reach; declaration cases read both holders' join options, `place.hold`, `place.tolerance` and a stated `stance`. `AutoMovieMotionContact.manner.test.ts:124-150` varies arrival, overlap and stay. A separate hold keeps the cube still until `parts`. The case checks the tip and cube at `contact`, `parts` and `end`. `checkVaried` replays seeds 7 and 19 in fresh sessions and tests two table rows.

Earlier CI passed all 59 cases in the four cited Motions test files. Those results predate the current test changes.

`AutoMovieMotionContact.test.ts` checks a giver, receiver and cargo moving together at 0.2 m/s. At contact, during the overlap, at separation and at the end it compares the cargo position and all six rates on both sides with free coasting. It previously passed.

The first gap comparison expected the largest separation. The meeting fails as soon as one direction is outside tolerance. `assertRelationGap.ts` checks that direction in the first site's frame before contact. The unreachable receiver previously passed.

The handover's pose and the receiver's relation share `contact`. A directional shift in the pose was lost in `settled`, even with correct giver and receiver clocks. The overlap cases do not establish the declared pose in the shifted frame.

`settled` now places each stance wish in its displaced reference axes. When `contact` coincides with the start, `leading` lets the base continue through the stay. The giver still releases at `parts`, and the receiver's interval still begins at `contact`. Verification must distinguish both support changes from the pose change.

Read the two grip intervals separately at `contact` and `parts`. At zero overlap the old grip ends when the new one starts. A change to an independent base key must leave both names intact. Compare the prop position and rotation in its reference frame across the transfer, including opposite signs of an equivalent quaternion.

- satisfied: false

# src/primitives/contact/AutoMovieMotionContact.ts#AutoMovieMotionContact.slide

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Declares a kept contact whose second frame follows an authored way in the axes of the first, with held and open directions given by the author. The points and pace pass into one path statement through `led`; nothing projects them onto the surface or times them. The path and the contact share the interval from `contact` to `end`, so `end` references the authored `lasts`.

`AutoMovieMotionContact.test.ts` plays a touch wandering along a table, `way.round`, a non-free `way.attitude`, `tolerance`, an absent `arrives` and "a slide beyond the reach of the arm reports its missed path"; declaration cases read the join options, including `load` and `friction`, and a stated `stance`. `AutoMovieMotionContact.manner.test.ts:152-178` varies arrival and stay, reads the endpoints and midpoint and checks joins at `contact` and `end`. `checkVaried` replays seeds 7 and 19 in fresh sessions and tests two table rows.

Earlier CI passed all 47 cases in the two cited Motions test files. Those results predate the current test changes.

`AutoMovieMotionContact.manner.test.ts:152-178` checks the two quarter times. The first check missed by 16.33 mm because it assumed one cubic. The default eased pace uses three cubic pieces. Integrating them at the centred peak gives 10.23% of the way after one quarter of the duration. That check and the ordinary, rounded and missed paths all passed in earlier checks.

In an earlier run, the missed path case in `AutoMovieMotionContact.test.ts` also compared the largest reported gap with the distance from the returned tip to the requested endpoint within 1 mm. It passed.

The sliding path retains its points, but a separate stance with `place.along` lost the shift in `settled`. The endpoint gap above measures the sliding site and cannot establish the stance's offset from its carrier.

`slide` now shares the surface and the moving frame between `joined` and `led` whenever their declarations contain variation. `stood` sends the conditional approach separately from the sliding path. `settled` preserves the oblique stance offset. The reported miss and the two moving frames at that time have no current comparison for a varied surface.

`sharedFrame` preserves an existing binding inside a displaced reference. The relation and path use the same two variable inputs. Measure normal gap independently of travel along the surface, and measure the final point error against the moving feature's reference extent. The path's own rounding allowance still applies.

- satisfied: false

# src/primitives/contact/AutoMovieMotionContact.ts#AutoMovieMotionContact.roll

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Declares a `surfaces` contact with absent turns open (`OPEN_TURNS`) unless `hold` states them, and an optional way. The builder spreads the authored join over one relation and adds the path when a way is given; no radius, angle or speed is computed, and rolling without slip follows from the relation the compiler solves. `begin` and `end` bound both.

`AutoMovieMotionContact.test.ts` plays a wheel turning by way over radius, finite `lasts`, a `hold` that lets it slip, a way it cannot roll and "an unpushed wheel without a prescribed way rests on its table under gravity"; its declaration case reads the join options, including `friction`. `AutoMovieMotionContact.manner.test.ts:227-251` varies duration in both directions and checks signed travel, height, full orientation within 0.5° and the join at `end`. `checkVaried` replays seeds 7 and 19 in fresh sessions and tests two table rows.

Earlier CI passed all 47 cases in the two cited Motions test files. Those results predate the current test changes.

In an earlier run, the way cut at 0.5 s missed by 93.742 mm at 0.39255 s. Kinematics now times the whole way before taking its prefix. In a later run, `AutoMovieMotionContact.test.ts` passed the check of the active contact, the rolling speed at the cut, all six rates across it and the subsequent motion on the table. The unpushed wheel also stayed at rest.

In the earlier run a 0.56 N push on the axle without a prescribed way left the wheel at rest and missed support by 2.854 mm. Kinematics had treated the support frame as a fixed joint. It now leaves travel open in that direction and asks Physics for the tangential reaction. With mass 2 kg, inertia 0.008 kg m² and radius 0.1 m, the effective mass is 2.8 kg. The reaction of −0.16 N gives 0.2 m/s² of travel and 2 rad/s² of spin.

In an earlier run, all four `AutoMoviePhysicsRollingResistance.test.ts` cases passed. The six roll and wheel cases in the two Motions files passed, including the pushed centre, orientation, speed and spin at 0.5 s and 1 s. Three further controls passed for the contact options, the rounded slide and the allowed slip.

When a path drives the rolling frame, `roll` repeats the frames in its surface relation and `led` path. A drawn shift can differ between those statements. The existing wheel samples use fixed sites and cannot detect a path drawn in a different contact frame.

`sharedFrame` now binds each variable surface and rolling frame separately for the path and contact when `way` is given. With `way: null` the relation alone names them. The no-slip displacement, axle angle and final frame still need same-revision comparison with those shared draws.

The reference frame can contain an already bound inner frame. `varies` leaves that binding in its original scope. A separate `way` must still read the same surface and tread as the relation. Compare the axle orientation, contact displacement and reference radius separately from the physical no-slip condition.

- satisfied: false

# src/primitives/contact/AutoMovieMotionContact.ts#AutoMovieMotionContact.press

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Declares one end touching an authored list of sites in order, each with its arrival and stay, with authored clearance, force and held directions. Each `contact<n>` counts from the previous `leave` (the first from `begin`), each `leave<n>` follows its own contact by the authored stay, and `end` follows the last `leave`; the index only names statements. An absent `force` states no load.

`AutoMovieMotionContact.test.ts` plays three places touched and left in turn, an absent `hold`, `when` given as an instant, a hand with two digits and a place beyond reach; its declaration case reads a stated `force`. `AutoMovieMotionContact.manner.test.ts:180-196` varies both approach times and the first stay. It checks the tip at both contacts and releases and checks the height between them against 0.63 m within 0.01 m. `checkVaried` replays seeds 7 and 19 in fresh sessions and tests two table rows.

Earlier CI passed all 47 cases in the two cited Motions test files. Those results predate the current test changes.

`AutoMovieMotionContact.test.ts` varies `clear` alone over 15, 30 and 45 mm. At 1.3 and 1.8 s the measured height above the table follows each value within 2.5 mm. The three trials previously passed. Earlier checks also passed for overlapping digits, varied timing and the comparison of the reported gap to an unreachable site with the actual tip.

The original `clear` field accepted only a number even though the public relation edge can name a staging quantity. A deferred stand-off needs the same value before and after each touch, and the same moving end must visit every site. The ordered contact cases above do not establish that draw identity.

`press` now accepts a staging number for `clear`, binds it once through `sharedNumber`, and passes it to both edges. `sharedFrame` retains one variable end across the ordered touches. The normal clearance, force and timing of each site still need independent comparison under a varying stand-off.

The force and directional constraints also come from one input each. Copies in consecutive relations can draw separate forces, curve times or held values. Motions must preserve the common inputs through all sites while leaving each site's timing independent.

For one site the end is read only once, so a binding on the whole action can change a manner that selects `touch0` alone. The clearance still appears on both edges.

`press` now uses `sharedDirections` and `sharedScalar` across sites. A held value, either bound, a kept or rested instant and each keyed force value, rate and time keep their own input names. A lone site retains its supplied end, hold and force. Both edges still use `@Contact/clear`. The public sequence must compare force against the curve, gap along the site's normal, full constrained orientation and both edges of each contact under separate site and group selections. No result on this revision establishes those observations.

- satisfied: false

# src/primitives/contact/AutoMovieMotionContact.ts#AutoMovieMotionContact.drive

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Declares a kept contact and the authored values of one joint of the thing in order, with times and pace; no force is claimed. With `arrives` it also locks that coordinate until `contact`. Each value becomes one instant counted from the previous one and one key, and the relation holds the end on the joint, so the builder computes no path. `lasts` counts from the last value.

`AutoMovieMotionContact.test.ts` plays a door hinge, a slider joint, `even` and `eased` paces, absent `arrives`, finite and `null` `lasts` and a value the arm cannot follow; declaration cases read the join options and a stated `stance`. `AutoMovieMotionContact.manner.test.ts:198-224` varies arrival, the first joint value and its timing. It reads the hinge at zero, halfway to contact and at contact, then checks joins of the tip and handle at `contact`, `value0` and `end`. `checkVaried` replays seeds 7 and 19 in fresh sessions and tests two table rows.

Earlier CI passed all 47 cases in the two cited Motions test files. Those results predate the current test changes.

In an earlier run, the two fixed roots shared the motion without an explicit leader. At 1.4 s the hinge reached 11.13° and 11.05° with a starting key. `AutoMovieMotionContact.test.ts` now assigns the hinge the lead with `lead: 0`. It checks rest in 65 approach samples, both half-way angles, the zero rate at reversal, opposite rates on the two legs and tip agreement with the handle within 1 mm. It passed. `assertRelationGap.ts` also verified the separation for the unreachable handle at the reported time.

Driving the coordinate does not cover its accompanying pose. `settled` dropped `place.along` from the pose at `contact`, independently of the control values. The hinge and slider results above do not cover the displaced frame.

The `leading` interval can now continue through the stay when the start and `contact` coincide. `settled` applies the directional component to the pose's reference. The lock and the keyed coordinate keep their authored clocks. The public hinge and slider cases need a same-revision check of the pose and control together.

`waits` used the interval from `begin` to `contact` even for an exact zero arrival. `boundStatement` requires time for that lock, contradicting the exact tie. The same conflict occurs for a zero sum or an instant alias. Motions must express the waiting condition through the public lock predicate without moving `contact`.

`drive` omits the lock for an absent or literal zero arrival. A positive literal still gives the lock a direct end at `contact`. For a reference or duration expression, `waits` spans the act and `while` negates the `after` predicate for `contact`. This leaves the contact instant and all later keys free from the waiting lock. `openedLocks` and `holdLocks` determine the active interval. No current result shows the hinge and slider immediately before and after an alias, a zero sum or a cut.

- satisfied: false
