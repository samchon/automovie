# src/templates/expression/reaction/AutoMovieMotionReaction.ts#AutoMovieMotionReaction.give

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`AutoMovieMotionReaction.ts` uses the named `GIVINGS` entry or the supplied declaration. `rises`, `holds` and `recovers` override its three durations independently. `limbsOf` and `trunkAt` pass leg lengths, signed direction factors, the selected share and `chestAngle` into the compiler. `Passage.course` holds the standing contacts and balance through `still`, `given`, `leaves` and `stands`. `Posture.play` takes the combined bend and face keys when present. Optional `Sign.give` uses the same three child moments, including `goes/stands` for the return. The outer aliases preserve the planned clock when `way` is cut. A varying `stood` uses `@Reaction/stood` for the standing course and the hand return. With no override both use `@Reaction/begin`.

`AutoMovieMotionReaction.test.ts` reads that both feet are held through every beat and that the standing beat and hand return share one clock, including an immediate return. `AutoMovieMotionReaction.bodies.test.ts` plays a `flinch` with its face, and `AutoMovieMotionReaction.manner.test.ts` varies the four durations of a `pulled` through `checkVaried` (both seeds, fresh replay, two table rows).

The stand and duration assertions previously passed in the joint selection of 39 cases. The check inspected declarations.

The flinch return previously passed in the three-case local selection. This run covered the added `end` comparison.

Earlier CI ran 21 cases in the three cited Motions test files. 16 passed and 5 failed. The body and manner cases for giving way passed. The stagger, both falls, varied half step and varied fall delay failed.

In an earlier run, the four custom plays and original flinch passed before the 43 s cap interrupted the selection. The new cases vary rise, hold and recovery one at a time. They check event order, feet, forward displacement, return and the root speed on both sides of every beat against one-sided differences. The eight declaration cases passed for the authored stand, three named reactions and a custom reaction with independent overrides. `AutoMovieMotionReaction.bodies.test.ts` checks a duck with both palms on the thighs, a brace with the lips pressed and both palms forward, and a blow that rocks the hips. Each checks the support of both feet, the return of the hips and the played rates across the three beats. Missing proof: the combined selection reached the 42 s limit without a result. The separate `duck`, `brace` and `rocked` selection also reached the 42 s limit. In another selection, the `rocked` case passed in 3.334 s before the slope walk reached the shared time limit. The isolated `brace` case failed before playback. `solveLeanGains.ts:469` read `begin` from an absent last interval. Kinematics now emits zero gains when the interval window is empty. The targeted `brace` case passed with this correction. The other two cases in the same run both failed in `AutoMovieMotionAnimal.test.ts` on a sliding foot. Motions must complete the duck and variation checks in CI.

`AutoMovieMotionReaction.test.ts` now reads the nested `goes` and `hands` instants through `findStatement`. The two return arrivals and the hand end must reference `@Reaction/goes/stands` even when the author supplies a cue or a reach. The pulled control must omit the hand group. `AutoMovieMotionReaction.bodies.test.ts` calls the lean off at 0.41 s. `playInterrupted` checks the chest in motion, the four contacts in `goes` ending together and the three later cues at 0.62, 0.93 and 1.49 s. `AutoMovieMotionReaction.test.ts` varies strength, direction and angular allowance separately and checks hip displacement, sink, signed chest angles and recovery. These changes remain unverified.

The earlier selection passed the giving-way support declaration. The shared watch found that `legShare` accepted only a number although `hold` permits a curve. The revised check narrows the scalar to a fixed `length` before reading both anchors. The cut control compares the public `given`, `leaves` and `end` with their corresponding moments in `way/goes`. The earlier result does not cover that change, the duck and hand recovery, or joint and link velocities at the moving cut.

Use the rest trunk length for the 0.5% displacement and dimension limits at the hips and chest, in the original standing frame. Compare the shortest trunk rotation including twist within 0.5°. Check any hand sign in the same clock against its own hand span and compare the face weights separately.

`give` binds `@Reaction/strength` before declaring the three displacement components, lean, tip and expression keys. Motions still needs a single drawn strength compared across the trunk and face at `given`, `leaves` and `stands`.

- satisfied: false

# src/templates/expression/reaction/AutoMovieMotionReaction.ts#AutoMovieMotionReaction.stagger

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`AutoMovieMotionReaction.ts` declares `still`, `tipped`, a lift and a catch per step, then `stands` in `Passage.course`. `tipped` targets a share of the first displacement from the held mass frame. `footfallsOf` connects a side’s open contact to the supplied `tipped` or previous `caught` name in declaration order. `footRaised` receives a sum of the previous and next displacements with half weights and the authored lift. If a catch is the same foot’s next departure, the catch has a placement goal and no empty interval. Otherwise `standsOn.footing` holds the sole until its named release. The final mass target spans both soles and balance resumes at `stands`. `standingAt` supplies one observation to the initial mass target, moving foot goals and footholds. The start resolves at `@Passage/begin` and a separate standing cue retains its own binding.

`AutoMovieMotionReaction.test.ts` reads that the foot which left catches each step and that each step is read once. `AutoMovieMotionReaction.bodies.test.ts` plays two steps with beat seconds and both feet stepped back, and `AutoMovieMotionReaction.manner.test.ts` varies the half step and checks both catches.

An earlier local two-step play reported an acceleration limit. The passing flinch check did not cover the extended stagger joins. Owner: Motions and Kinematics owners. Repair: trace the limit in playback and repeat the body case.

Earlier CI ran 21 cases in the three cited Motions test files. 16 passed and 5 failed. The body and manner cases for giving way passed. The stagger, both falls, varied half step and varied fall delay failed.

`AutoMovieMotionReaction.bodies.test.ts` checks the right sole at `caught0` and the left at `caught1`. `AutoMovieMotionReaction.manner.test.ts` makes the same checks with one shared draw for all half steps. `assertSupportRate` measures the incoming vertical speed and the speed of each newly planted sole from the two sides of the returned path.

In an earlier run, all five stagger declarations lacked an explicit departure for the raised sole. `stagger` now uses the same release as the support interval. The first lift starts at `tipped` and the rest at the preceding catch. In a later run, all 11 selected stance and stagger checks passed, including the right foot stepping again immediately at `caught1` in sequences of 8, 16, 30 and 300 steps. Missing proof: Motions must run the new checks after the stagger compiles without errors and resolve the outstanding playback findings with Kinematics.

`stagger` supplies `tipped` and each preceding catch directly to `footfallsOf`. A repeated catch and departure share an instant, so the next swing has a landing goal there and no zero-length support. `AutoMovieMotionReaction.test.ts` switches the second side under renamed soles. It requires the same clock, the other heel and pads still held on a repeat, and the first shoe alone held on an alternating step. The cut at 0.55 s in `AutoMovieMotionReaction.bodies.test.ts` falls after the right foot leaves and before it lands. Only the left heel and toe pads may still bear just before the cut. Both catches must keep their planned times. The mass target must scale with the first catch alone. Varying the second catch leaves the tip and the first foot’s midpoint and height unchanged. These changes remain unverified.

The earlier Reaction and Stance selection passed the alternating catch and support clock. `footfallsOf` links each departure to the previously open stand. `stagger` supplies a placement at a coincident release without creating an empty contact. At 0.55 s `playInterrupted` requires a single end event per incoming contact, continuous joint and link speeds and one event for each planned beat, including both later catches. That check, the revised fixed-length check for the free sole and the second catch under a varied half step still need verification.

At each catch compare the stepping site in the standing frame against its authored displacement. Use the rest sole length for the 0.5% position and size limits and 0.5° for full rotation. At the tipping and recovery beats compare the mass position against the declared target with its own spread, independently of contact order.

`stagger` passes the named passage start or explicit standing cue through `standingAt` to `standsOn`. Its `footing` places both the original heel and pad contacts and each subsequent sole. Motions still needs a late start with an asymmetric catch checked through both releases.

`stagger` gives each catch its own numbered `@Passage/catch` value. `footfallsOf` carries the same step into the next swing’s starting frame. The first step also supplies the tip term. Motions still needs the mass target and sole positions compared with differently drawn catches, including consecutive catches by one foot.

- satisfied: false

# src/templates/expression/reaction/AutoMovieMotionReaction.ts#AutoMovieMotionReaction.fall

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`AutoMovieMotionReaction.ts` passes `ground` and the starting reference to `floorWays`, then `beatsOf` orders the chosen poses after `still` in a `Passage.course`. Backward, the standing contacts continue while the seat engages at `seated`, lower back at `rolls` and upper back and head at `supine`. Forward, heels release at `still`, pads stay tucked, knees bear from `kneels` to `braced`, palms from `braced` and abdomen and sternum from `prone`. Each approach starts at the preceding beat. The supplied bends, leans and limb-relative offsets describe the respective poses. Both branches balance only until `still` and put the contacts under the course cut. `sharedFrame` names a varying floor `@Passage/ground` before `floorWays` constructs any approach or support. Each contact observes that ground at its own time. `standingAt` supplies the same starting pose to all the held sites.

`AutoMovieMotionReaction.test.ts` reads which parts come to the ground in turn both ways. `AutoMovieMotionReaction.bodies.test.ts` plays both falls, `AutoMovieMotionReaction.contacts.test.ts` plays rounded-seat and shifted-stance controls, and `AutoMovieMotionReaction.manner.test.ts` varies the delay of a back fall.

An earlier local run of the falls timed out. The passing flinch check did not exercise either fall or the added landing checks.

Earlier CI ran 26 cases in the four cited Motions test files. 19 passed and 7 failed. The body and manner cases for giving way passed. The stagger, both falls, varied half step and varied fall delay failed. The rounded seat and shifted stance controls also failed.

`AutoMovieMotionReaction.bodies.test.ts` checks the landing of the seat and back in order, then the knees, palms and trunk in the front fall. The knees leave when the palms take over. `AutoMovieMotionReaction.manner.test.ts` checks the backward landings against a frame under the initial feet as the delay varies. Missing proof: Motions and Kinematics must resolve the playback failures before the new one-sided support speeds can be verified.

`AutoMovieMotionReaction.test.ts` changes only palm reach and checks both offsets, the approach from `kneels`, and unchanged knee contacts, beats and other goals. `AutoMovieMotionReaction.contacts.test.ts` uses fixed poses of the average rig and the rounded seat from `placeAthlete`. Forward readings must satisfy the original height, normal, heel, knee and toe limits, including the displaced pad and rotated seat controls. The fixture no longer fits joint angles to the declaration. The two cut cases in `AutoMovieMotionReaction.contacts.test.ts` share those same rigs. At 0.45 s a backward fall must still have all four foot contacts, a forward fall just the toe pads. The first planned landing remains at 0.7 s on both clocks. The front fall checks both hip and elbow pairs, lean angles, knee reach and opposite palm offsets. The back fall changes the seat and the roll angle separately through all three poses. These changes remain unverified.

The two declarations for the order of back and front contacts passed in the earlier selection. The new scalar guard for seat displacement keeps the same leg anchors. The 0.45 s cuts distinguish four foot releases on the back fall from two pad releases on the front fall. Each release now needs an event, with link and joint rates carried through it. Both sequences, the displaced pad and rotated seat controls and the varied delay remain unverified on this change.

Motions needs each contact compared against the same moving ground in front and back falls, including the palm and sternum heights after a varying approach. The uncut and interrupted falls must agree up to each cut and retain their distinct later contact histories.

Compare each contacting part in ground coordinates. Fix its reference span on the rest body before the fall, then bound final displacement and size error by 0.5% of that span and full rotation error by 0.5°. A gap in palm support or a premature heel release fails independently.

`fall` passes `standingAt` directly into the held body and foot declarations. Motions still needs the first loss of support and floor contact compared with a separate standing observation.

`fall` passes the roll and forward leans to `beatsOf`. Both hips use `@Passage/kneelHip` and both elbows use `@Passage/braceElbow` through `limbsBent`. `floorWays.knee` and `floorWays.palm` take the paired placements from the same leg span with separate forward and outward bindings. Motions still needs the knee and palm contacts compared through the transition from braced to prone.

- satisfied: false
