# src/templates/interaction/handling/AutoMovieMotionHandling.ts#AutoMovieMotionHandling.pickUp

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`Contact.handOver` keeps the old support through the receiver’s loading phase. When a finite grip bounds a carry with no separate stay, the reach names `takes/end`. In `AutoMovieMotionHandling.test.ts` compare load displacement relative to the receiving grip within 0.5% of the load extent and held attitude within 0.5°. The clearance and release sequence still need their own current result.

`leaving` faces the support site and assigns its clearance at separation. `Contact.handOver` keeps it until `takes/parts`. `closesBehind` shares `takes/contact` and `takes/parts`, then follows the independent grip lifetime. The carrying reach starts at parting. Its arrival ends the pickup even if the grip remains active. Motions still needs to compare the last supporting contact and first carried pose under unequal loading and holding times.

Composes a `Contact.handOver` from the support, when given, to the grip, the members closing behind it and the carried place from the moment the support parts. Grip, support, times and carry are inputs; `stays: null` keeps the place, or until the take ends when `holds` is finite.

`AutoMovieMotionHandling.test.ts` plays `closes`, `support` and `carry` both null and set, numeric `stays` and a stated `stance`. `AutoMovieMotionHandling.manner.test.ts` checks support, grip and carry through `checkVaried` (both seeds, fresh replay, two table rows). "a holder comes at the asked second..." in `AutoMovieMotionCollaboration.test.ts` states `stays: null` with `holds: null` in eight combinations. Earlier CI failed it, and a separate local run passed all eight before the latest holder-link velocity change.

`AutoMovieMotionHandling.test.ts:127-130,379-394` calls `assertJoined` for the arm and cube through pickup. With `stays: null` and `holds: 1.2` the case reads the carried place and grip through the hold ending at 2.1 s.

Earlier CI ran 49 cases in the three cited Motions test files. 48 passed and 1 failed. The failing holder case in `AutoMovieMotionCollaboration.test.ts` calls `Handling.pickUp` directly. The holder case reported a 0.918406 deg/s jump in `lift.about` at 1.15 s. The relay cases passed. A separate local rerun passed all eight holder combinations.

"a thing whose holder lets go on the way keeps the speed that it has" turns the arm by keys with an eased pace and ends the grip halfway. It failed in an earlier run. At 1.4 s the joint stood at 12.27 degrees instead of about -5.96. The thing was at rest, and the report still answered both keys as met. The other 35 cases of the file passed in that run.

In `AutoMovieMotionHandling.test.ts` the holder releases the load halfway through its turn at 1.4 s. The test compares the velocities immediately before and after release. Kinematics limited the pace correction to the frames led by the relation. Its owner reported that this case and four pace controls previously passed together. Motions still needs the full suite.

`AutoMovieMotionHandling.manner.test.ts` now checks both the tip and the cube through `contact`, `lifts` and `end`. The moving release case did not establish the varied approach and lift rates or the relay’s transfer.

In `AutoMovieMotionHandling.manner.test.ts`, between `lifts` and `end` the cube is already off its support. The cut checks its velocity and the grip’s release against an uninterrupted carry.

- satisfied: false

# src/templates/interaction/handling/AutoMovieMotionHandling.ts#AutoMovieMotionHandling.takeFromCarrier

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The forwarded pickup retains `until` on its movement and omits both support and carry. No second duration is introduced for the following extraction. Check the tip against the carrier opening within 0.5% of the opening width and the held attitude within 0.5°. `AutoMovieMotionHandling.test.ts` still needs a common result for pickup, extraction and the uninterrupted external guide.

`pickUp` receives the original grip and closing members with no giver or carrying reach. The public `end` therefore coincides with `lifts`, while the receiver may remain closed. The carrier’s guide belongs to the caller. In a following `drawFromCarrier`, the remaining check is continuity of that guide and the receiver through the extraction, including a cut before the lift.

States `pickUp` with `support`, `carry` and `stays` null, so the grip bears a thing that stays with its carrier.

`AutoMovieMotionHandling.test.ts` plays `closes` and `holds` in both forms and reads a compiled stance bearing. `AutoMovieMotionHandling.manner.test.ts` checks the grip through `checkVaried`.

`AutoMovieMotionHandling.test.ts:182` calls `assertJoined` for the arm and cube roots at `takes/contact`, `takes/end`, `draws/drawn` and `draws/end`.

Earlier CI passed all 41 cases in the two cited Motions test files. Those results predate the current test changes.

The taken case previously passed. It measures the speeds of the tip and of the grip place along the played path, and both are within 0.001 m/s of zero on either side of `takes/contact` and `takes/end`. Motions still needs a passing full run.

The varied carrier case now compares the tip and the cube through `contact` and `end`. The external rest ends on the latter beat, so matching a final grip position alone would miss a rate discontinuity there. The paired joins have no verdict.

In `AutoMovieMotionHandling.manner.test.ts`, the interrupted reach stops short of `contact`. The hand must not take a later grip in that way, and the other performer must still take the load.

- satisfied: false

# src/templates/interaction/handling/AutoMovieMotionHandling.ts#AutoMovieMotionHandling.putDown

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`placing` hands the same receiving frame to `Contact.handOver` regardless of whether an opening movement follows. A null return aliases `end` to `leaves`. In `AutoMovieMotionHandling.test.ts` compare the landed frame relative to the support within 0.5% of the footprint extent and 0.5° including twist when held. Compare the release clearance independently. Current playback is unverified.

With no passage targets, `placing` forwards `arrives` directly to `Contact.handOver`. The receiver uses `facing` and the specified approach clearance. `Posture.show` starts opening at `places/contact`, while the optional `Reach.bring` starts withdrawal at `places/parts`. The resting contact can outlast `end`. Motions still needs to compare the supported site and hand rates at both events when the prior grip is supplied externally.

Composes a `Contact.handOver` from the holder to the place, with the approach over the authored `clear`, an optional opening and an optional return from the holder's parting. All values are authored.

`AutoMovieMotionHandling.test.ts` plays `opens` and `stays` in both forms and reads a compiled stance bearing. `AutoMovieMotionHandling.manner.test.ts` checks rest and return through `checkVaried`.

`AutoMovieMotionHandling.test.ts:127-130` calls `assertJoined` for the arm, tip, cube and top at `puts/contact`, `puts/leaves` and `puts/end`.

Earlier CI passed all 41 cases in the two cited Motions test files. Those results predate the current test changes.

In an earlier run, all four lift and set-down cases passed. The three linear components of cube velocity are within 0.001 m/s of zero on both sides of landing. `assertActJoins` checks the order and the one-sided velocities through the return. Motions still needs a passing full run.

`AutoMovieMotionHandling.manner.test.ts` now calls `assertActJoins` on both participants at `contact`, `leaves` and `end` in the varied set-down. The earlier landing checks do not prove the hand’s return rates when the placement and release times change.

In `AutoMovieMotionHandling.manner.test.ts`, the cut checks the moving load before it meets the destination. It excludes later contacts from the stopped way and preserves the other placement.

- satisfied: false

# src/templates/interaction/handling/AutoMovieMotionHandling.ts#AutoMovieMotionHandling.putDownAperture

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The seating clock followed `passes/end`, but `Contact.handOver` could start approaching the support from the beginning of the entire passage. `placing` now gives `receiver.begin.approach.from` the same `passes/end`, while the giver’s grip still starts at `begin`. The current aperture case has no verified approach result.

The `through` tuple keeps the caller’s order, with each approach and coordinate restriction attached to its own target. Check the traversing frame at each named arrival within 0.5% of the opening width and 0.5° for constrained rotation. The clearance condition still applies independently. `AutoMovieMotionHandling.manner.test.ts` has no current result for the joined passage and seating.

`placing` preserves the entire target tuple in `Reach.through`. `comes` gives `seated` the final `passes/end` as its predecessor, so the giver remains active through the passage and the release overlap. Changing one intermediate cue must shift the dependent seating without replacing a separately named arrival. The unresolved comparison includes clearance at each target and the contact and withdrawal rates at the far side.

Composes `Reach.through` over the stated places and then `putDown`'s handover, arriving an authored time after the last of them. Places on the way and times are authored.

`AutoMovieMotionHandling.test.ts` plays one and two `through` places and `returns` set and null. `AutoMovieMotionHandling.manner.test.ts` varies the passing, seating and release times through `checkVaried`.

`AutoMovieMotionHandling.test.ts:397-418` calls `assertJoined` for both roots at the opening, contact, release and placement end. This case checks a member opening from -45° to -30° and a 0.5 s stay.

Earlier CI passed all 41 cases in the two cited Motions test files. Those results predate the current test changes.

In the stated holder case, `AutoMovieMotionHandling.test.ts` checks the ordered events from the opening to the end of support, both sides of each beat, and a positive bend rate halfway through opening. It previously passed.

The two-opening case in `AutoMovieMotionHandling.test.ts` failed in earlier CI. Its focused replay passed. It checks the carried thing at both openings and the returning hand. Motions still needs a passing full run.

The varied set-down compares tip and cube at `way/passes/arrival0`, `contact` and `end`. This exposes a jump at the opening even if the final position is correct. The earlier two-opening replay predates the new joins.

In `AutoMovieMotionHandling.manner.test.ts`, the cut precedes the first passage mark `way/passes/arrival0`. The companion load must still travel through the opening and reach its support.

- satisfied: false

# src/templates/interaction/handling/AutoMovieMotionHandling.ts#AutoMovieMotionHandling.drawFromCarrier

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`drawn` releases the guide even when a later carrying reach extends the public end. An interrupted draw must suppress that later reach. Compare the extracted frame in the carrier axes within 0.5% of the guide length and 0.5° on fixed turns. The two-sided tip and load rates in `AutoMovieMotionHandling.manner.test.ts` remain unverified here.

`Contact.hold` keeps the authored guide from `begin` to `draws/arrival`. `brought` uses the free target’s own timing. The optional second reach begins at that very arrival, which also defines `drawn`. The outer end moves only if the carrying reach exists. The guide’s open direction and the item’s rates on both sides of extraction need comparison through the public consumer.

Composes a guide held until the free place is reached and an optional carry from there. Guide, places and times are inputs.

`AutoMovieMotionHandling.test.ts` plays `carry` set and null. `AutoMovieMotionHandling.manner.test.ts` checks guide clearance and carry through `checkVaried`.

`AutoMovieMotionHandling.test.ts:182` calls `assertJoined` for the arm and cube roots at `draws/drawn` and `draws/end` after the take.

Earlier CI passed all 41 cases in the two cited Motions test files. Those results predate the current test changes.

The same case measures the velocity at `draws/drawn` along the played path. The thing has no speed across its guide before it, the velocity is equal on both sides within 0.001 m/s, and the tip has the velocity of the grip place on both. It previously passed. Motions still needs a passing full run.

`AutoMovieMotionHandling.manner.test.ts` compares both sides of `drawn` and `end` on the gripping tip, cube root and top. The fixed guide test cannot establish the same transfer when draw and carry times vary.

In `AutoMovieMotionHandling.manner.test.ts`, the interruption halfway to `drawn` compares the moving tip and load against the original draw. The control must still complete the withdrawal.

- satisfied: false

# src/templates/interaction/handling/AutoMovieMotionHandling.ts#AutoMovieMotionHandling.ram

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The waiting and deposited depths can now remain staging operands. They are distinct from each other and from the two rows of the coupling. A variable start, a different final depth and an interrupted drive still need separate controls.

An omitted guide lead also has meaning. Forcing it to one suppressed the compiler's choice of leader when another relation already drives a body. `passageJoin` must preserve the absence in all three phases. Compare the resulting drive with an explicit lead and with a second moving support. The earlier single-support results do not prove these controls.

An interruption during the drive stopped `rides` but left a later unconditional `stays` at the planned depth. For an interruptible ram the outer choice at `home` now requires `way/rides` to be active on the incoming side. A cut before arrival must leave the final hold absent. A cut during withdrawal must preserve an already deposited load. Both paths still need independent playback.

The three passage relations replaced an explicit lead with a constant. A supplied lead must retain its scalar or curve across `waits`, `rides` and the outer `stays`. A kept observation must also remain common to all axes that read it. Both joins and the withdrawal still need playback on the changed declarations.

A pushed guide with an entry speed and a release clearance repeated both at `contact` and `home`, although only its driven direction changes there. `internal/handling/passageJoin.ts` assigns entry and closure to `waits` and departure to `stays`. `sharedScalar`, `sharedNumber` and `sharedMoment` bind the load, cord, tolerances and individual exclusion cues across all three relations. Current handoff speeds are unverified.

The guide and mouth previously read separate variation, and the final hold lies outside `way`. `sharedFrame` and `sharedApproach` bind the entry. `inPassage` calls `passageJoin`, which uses `@Handling/../` inside `way` and `@Handling/` outside it for the same two frames and transverse directions. `leading` covers entry at the start. `readShared` in Kinematics resolves the scope before comparing input declarations. Compare the driven point in passage axes within 0.5% of guide length and held rotation within 0.5° in `AutoMovieMotionHandling.test.ts`. Scope resolution and playback are unverified.

`joined` retains the guide from `contact` through withdrawal. `wished` fixes the open translational directions only at the mouth. `inPassage` leaves the driven direction open on `rides`, and `followed` sends the two tool and object depths in order to a table coupling from `contact` to `home`. The driven object stays at its specified value while the tool dwells and returns. Motions must still establish the coupled travel and the separation rates when only the tool timing changes.

Composes the tool going to the mouth, down to its place, staying and coming out, with a pushed thing that waits, rides and follows a two-row table of the authored depths. Where the guide leaves a direction open, a wish at contact states only that direction from the authored hold.

`AutoMovieMotionHandling.test.ts` plays `pushes` null and set with finite and null `holds`, reads the mouth at contact, that guide and driven load miss nothing between contact and home, and a compiled stance bearing with every balance row met. `AutoMovieMotionHandling.manner.test.ts` varies the times with `pushes` null and set.

Earlier CI passed all 41 cases in the two cited Motions test files. Those results predate the current test changes.

The guided push previously passed. The arm and driven load both pass the ordered contact, home, leaving and end checks, including rates on either side.

In an earlier run with varied times, the case with `pushes` null passed and the one with a driven thing failed. The target `guides` was missed by 1.896 mm in y at 1.372 s.

In an earlier run of both forms, the free tool passed. With the driven cube the guide missed in Y between 1.340456 and 1.438463 s. With the Kinematics changes, both `ram varies` cases passed in a later run. The driven case passed again after a transient Physics import had stopped an earlier attempt before the tests ran. The motion suite and its consumers still need verification on the same revision.

The varied ram now orders `contact`, `home`, `leaves` and `end` for the tool and, when present, the driven cube. Motions must verify the joint and body rates there as well as the depth relation between beats.

In `AutoMovieMotionHandling.manner.test.ts`, during the drive from `contact` to `home` the test cuts the ram and compares the tool and cube on both sides. The companion tool must still drive home and withdraw.

- satisfied: false

# src/templates/interaction/handling/AutoMovieMotionHandling.ts#AutoMovieMotionHandling.feed

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`sharedFrame` binds `thing` and `into` separately across waiting, travel and rest. Independent offsets could previously move the attachment at a join. Compare local displacement to 0.5% of the receiving feature extent and the six retained directions to the pose at `home`, including a 0.5° rotation limit. `AutoMovieMotionHandling.manner.test.ts` still needs the varied frames and table endpoint checks together.

`joined` emits the optional waiting relation up to `takes` and the ride from `takes` to `home`. `followed` retains each supplied direction, leader and row order. No interpolation occurs in the template. At `home`, zero omits the rest, a finite stay names `end` and null keeps the six `keptFrom` directions open-ended. The remaining comparison changes one leader trajectory and checks each follower at the row boundaries and through the final hold.

Composes the thing waiting at `rest`, riding into place while following each authored table of rows against a member, and staying where it is left. Rows, member, times and the hold of the ride are inputs.

`AutoMovieMotionHandling.test.ts` plays `rest` set and null and finite, null and 0 `lasts`. `AutoMovieMotionHandling.manner.test.ts` checks wait, tracking and stop through `checkVaried`.

Earlier CI passed all 41 cases in the two cited Motions test files. Those results predate the current test changes.

The driven load test previously passed. `assertActJoins` checks the driver and cube through the start and end of the ride and at the end of the hold. Motions still needs the full suite.

The varied feed now checks both the driving arm and the cube at `takes`, `home` and `end`. Holding the final height alone would miss a rate jump at the driven-to-held transition. These checks await playback.

In `AutoMovieMotionHandling.manner.test.ts`, the cut between `takes` and `home` occurs while the separate lift joint is moving. Only the feed receives `until`. Its driver and the adjoining feed retain their original inputs.

- satisfied: false

# src/templates/interaction/handling/AutoMovieMotionHandling.ts#AutoMovieMotionHandling.bring

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Each indexed `Reach.bring` gets its own target and approach. At zero stay, `goalInterval` retains the last arrival as a point while an earlier arrival can still have a finite hold. Check each end against its own target within 0.5% of that arm’s span and 0.5° for held orientation. `AutoMovieMotionHandling.test.ts` still needs the coincident and reordered arrival controls together.

`brought` maps each target independently to `Reach.bring`. `comesLast` writes a lower bound for each `arrival`, leaving the compiler to identify the latest one. `follows` sets the shared release from that bound. An early target must stay on its mark while the others approach. Motions still needs opposite arrival orders, equal durations with independent draws and a cut between the two arrivals.

Composes bringing all ends to their marks, `brought` at the later arrival, and holding them for the authored stay.

`AutoMovieMotionHandling.test.ts` checks that `brought` comes with the later end, `end` follows the stay and both ends rest at their marks. `AutoMovieMotionHandling.manner.test.ts` checks held marks through `checkVaried`.

`AutoMovieMotionHandling.test.ts:262` calls `assertJoined` for both tips at `brought` and `end`.

Earlier CI passed all 41 cases in the two cited Motions test files. Those results predate the current test changes.

The earlier tip reaches its own mark at 0.7 s before the second arrives at 1 s. The test reads both sides of that arrival and checks its rates through the common hold. It previously passed. Motions still needs a passing full suite.

Both arms now have a join at `way/brings0/arrival`, `brought` and `end` in the varied case. The first tip must wait while the second one is still moving. The different landing times and the common release need a passing replay.

In `AutoMovieMotionHandling.manner.test.ts`, the interrupted reach ends before `way/brings0/arrival`. Both original destinations are still checked on the unaffected performer.

- satisfied: false

# src/templates/interaction/handling/AutoMovieMotionHandling.ts#AutoMovieMotionHandling.pour

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The lip offset was restricted to fixed metres. The three reaches need one shared gap even when a table or draw supplies it, measured along the moving mouth normal before, during and after tipping. The current run has not established that invariant.

`sharedFrame` names the lip and mouth separately. `sharedDirections` binds the upright attitude across approach and recovery, while `tipped` remains independent. Without those bindings a scattered mouth could change at the start of flow. In `AutoMovieMotionHandling.test.ts`, check the local gap within 0.5% of the mouth diameter and the full constrained turn within 0.5°. Current moving-mouth playback remains unverified.

`shifted` puts the gap on the receiving mouth’s local Y axis. The three `brought` calls use that live frame with the supplied turn freedoms. The flow ends at `tips/end`, which starts the upright recovery. `borne` supplies the stance through the final arrival. The pending comparison follows a moving mouth and checks lip displacement and twist, including the rates at both ends of flow.

Composes the lip coming over the mouth upright, tipping with a flow and being set upright, each from the previous arrival. Gap, attitudes and times are authored.

`AutoMovieMotionHandling.test.ts` plays `pour` with an unstated and a bearing `stance` and reads the compiled bearing. `AutoMovieMotionHandling.manner.test.ts` checks lip position and tilt angles through `checkVaried`.

`AutoMovieMotionHandling.test.ts:306-308` calls `assertJoined` for the jug and lip at `over`, `tipped`, `rights` and `end`.

Earlier CI passed all 41 cases in the two cited Motions test files. Those results predate the current test changes.

Both pouring cases previously passed. `assertActJoins` compares the instant sequence against the independently specified over, tipped, rights and end order and checks the lip pose and rates on both sides. Motions still needs a passing full run.

`AutoMovieMotionHandling.manner.test.ts` now checks the lip and its rates at `over`, `tipped`, `rights` and `end`. The rig turns about X only. Its 0° and 70° poses now use the 0.5° rotation limit instead of 0.6°. The varied checks are unverified.

In `AutoMovieMotionHandling.manner.test.ts`, the cut from `over` to `tipped` catches the lip in motion before the full tilt. The second pour must still tip, flow and return upright.

- satisfied: false

# src/templates/interaction/handling/AutoMovieMotionHandling.ts#AutoMovieMotionHandling.play

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

An immediate `contact0` could leave the stance with an empty approach. `leading` now names the first listed voice’s contact and keeps the base until `end` on coincidence. In `AutoMovieMotionPlaying.test.ts`, compare the tip in the key frame within 0.5% of key travel and held turns within 0.5°. The simultaneous contact and moving-cut cases remain unverified.

`stood` anchors the pose to `contact0` of the first listed voice, even if another voice touches earlier. Each `Contact.press` follows its own preceding release. `comesLast` places a bound on every voice end, which also determines the support lifetime. Motions needs the listed voice to arrive second and another voice to finish last, with independent press durations and uninterrupted support through the final release.

Composes a `Contact.bear` of the supports, when given, and one `Contact.press` per voice from the begin; `end` is the last voice's end. Voices, supports and stance are inputs.

`AutoMovieMotionHandling.test.ts` plays empty and borne-instrument `supports` and reads a compiled stance bearing. `AutoMovieMotionHandling.manner.test.ts` checks key contact through `checkVaried`.

`AutoMovieMotionHandling.test.ts:334-335` calls `assertJoined` for both players at the contacts and releases of their own voices.

Earlier CI passed all 41 cases in the two cited Motions test files. Those results predate the current test changes.

With 5 N and with 20 N the second-hand case finds the authored force as the load of both touches. Along the played path the tip rests on each place while it touches it and does not move through it before or after. Both forces previously passed. Motions still needs a passing full run.

In `AutoMovieMotionPlaying.test.ts`, removing the playing voice from the carrier leaves zero contacts. With the voice present, the same carrier and key samples must also place the measured tip on the key through the stroke and bind it from 0.2875 to 0.5625 s. The isolated rest on two wires moved to `primitives/contact/AutoMovieMotionContact.wires.test.ts` and the parallel-plane fixture to `internal/test/staging/playingNeck.test.ts`.

In `AutoMovieMotionHandling.test.ts`, reversing the listed voices changes the stance target even when the other voice plays first. Both ends still constrain the finish. The support check follows the holder across the gap between the two notes and requires its relation to end with the second release at 1.2 s. The new assertions remain unverified.

A single midpoint did not establish a full press. `AutoMovieMotionHandling.manner.test.ts` checks the fingertip at contact, midpoint and release and both joins. The overlapping voices in `AutoMovieMotionPlaying.test.ts` follow the last release into the return in `FingerActs.text`. These changes await execution and review.

The moving-key samples ended at the boundaries of each 12.5 ms stroke. A finger could leave the key between them. `AutoMovieMotionPlaying.test.ts` uses the authored 10 mm cubic stroke with zero endpoint speeds to check quarter positions and rates on descent and return. It follows the same surface in the carrier controls with and without contact and in the fresh replays. These checks remain unverified.

`AutoMovieMotionPlaying.test.ts` now follows each `plays/way/<tip>/way/touch0` to its own distal site and fret in either voice order. It checks the two active sets across 0.3 and 0.8 s, one-sided rates, forward and backward batches and scalar reads. Swapping fret assignments and moving one release to 0.55 s vary independently. Both strum stops must last to 1.22 s. The earlier selection timed out before any verdict and predates these controls.

In `AutoMovieMotionHandling.manner.test.ts`, the moving cut precedes `way/key/contact0`. The interrupted voice must not start a later key contact while the companion voice must press and release its key.

- satisfied: false
