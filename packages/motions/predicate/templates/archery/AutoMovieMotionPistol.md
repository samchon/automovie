# src/templates/archery/AutoMovieMotionPistol.ts#AutoMovieMotionPistol.carry

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`AutoMovieMotionFrame.on`, `held` and `beside` supply the sight and stand references. Each `round` now accepts an authored staging number. `pistolGrip` places it once in a signed turn about the grip axis. `AutoMovieMotionGrip.closes` supplies the two grasps to `Closing.close`, retaining the primary index exclusion and the support thumb and fingers. Motions still needs an independent approach angle for each hand while the grip radii and acquisition clock remain fixed.

Previously, each look and the aimed sight could draw a different offset for one mark. `placeOf` now passes the mark through `src/internal/statement/sharedFrame.ts`. A scattered mark takes `@Pistol/mark` unless the caller supplied a sharing name. `raised` gives that same reference to `AutoMovieMotionAttention.attend`. Each goal observes the moving frame at its own time. Ready carriage uses the mark for gaze alone and passes the three offsets through `sized.place` in leg lengths. `AutoMovieMotionFrame.turned` takes the negative of the muzzle rise as a signed term about local X. The same public builder receives the independent signed hand angles from `pistolGrip`.

`sharedMoment` preserves the named stand and binds each variable offset, share and divisor under `@Pistol/stand`. Without a stand the frames read `begin`. `sharedNumber` binds the angular tolerance separately before `bounded` declares both signs on every axis. The head and eyes retain their separate joint lists and angular limits. A fixed mark cannot demonstrate that gaze and sight follow one scattered moving point. Motions still needs that case with both stand choices.

`carry` calls `placeOf` with the chosen carriage. For aim, the shooting eye at `stood` or `begin` supplies the origin and the held body supplies the axes. A mark adds an upright aimed frame. The sight target shifts along that line by `reach`. A second `Reach.bring`, named `eyeLine`, holds the eye position with open turns from `sights/arrival` onward. Ready carriages use signed lateral, vertical and forward leg shares and the stated pitch. They have no eye position goal. `within` declares symmetric angular bounds.

In `raised`, `src/internal/shooting/pistolGrip.ts` passes each hand’s radius, axial offset and mirrored rotation to `src/internal/handling/grip.ts`. `grip.bar` references the palm and the hand-to-knuckle span. The primary `Contact.hold` starts at `begin` with a firm grip. The support joins at `sights/arrival` with rotation about the grip free. `Closing.close` takes the ordered digit solids and joint lists from `grip.closes`, including depth and spread. The primary index remains separate. `shapes` gives it the extended pose through `Posture.show` and a second show keeps the trigger at zero.

`Reach.bring` owns the sight arrival. Both `shown` and `end` name it. The hand holds, closing constraints, sight target, index and trigger continue past that moment until the enclosing `way` is cut. The compiler resolves the moving mark, finger contacts and arm reach.

`AutoMovieMotionPistol.test.ts` reads, for either hand, the eye behind the sights, the reach, the ready side and the muzzle, and the two holds and free index. `AutoMovieMotionPistol.bodies.test.ts` mirrors `aim` and `lowReady` between the hands and raises to a mark, `AutoMovieMotionPistol.highReady.test.ts` mirrors `highReady`, `AutoMovieMotionPistol.hold.test.ts` checks the start of the primary grasp, and `AutoMovieMotionPistol.manner.test.ts` varies `arrives` through `checkVaried` (both seeds, fresh replay, two table rows).

Earlier CI ran 17 cases in the five cited Motions test files. 13 passed, 2 failed and 2 did not finish. The wrist-reach and mirrored firing cases failed. Both carry and fire under a manner reached the 240 s step limit without a verdict. The palm-reach case passed.

The stale hand joints and the displaced initial grip in the manner fixture were corrected. The initial grip and floor controls passed together. `AutoMovieMotionPistol.bodies.test.ts` now checks both hands at `shown` and delays the raise by 0.2 s with a stated stand for both `aim` and `lowReady`. The local selection reached its 42 s limit before returning a result. Motions still needs CI playback of both sight references, the moving joins and the varied raise.

The support and closing fingers follow `sights/arrival`. For a mark, `src/templates/interaction/social/AutoMovieMotionAttention.ts#AutoMovieMotionAttention.attend` takes `closing.looksArrives` once for `looks/arrival`. A zero follow interval ties `looks/turned` to it. The nested `Reach.look` groups keep the eyes and head on the mark. The gaze clock remains independent of sight arrival. Motions must migrate the former `looks0` through `looks2` and direct `eyeLine` goal assertions in `AutoMovieMotionPistol.test.ts` to those moments and `way/eyeLine/way/arrives`, preserving the independent draws and support timing. `AutoMovieMotionPistol.manner.test.ts` checks the two bodies and the active holds on either side of `shown`. These changes await playback and review.

`AutoMovieMotionPistol.manner.test.ts` previously used `pistolGrip` to set up the grip that `carry` must find. The fixture now places the grip relative to the right palm from the 100 mm by 10 mm middle knuckle offset, the rig scale and the authored radius and rotations. The initial pose control checks both position and rotation. The report in earlier CI leaves the manner variants unresolved.

`firearmCases.ts` gives `presented` a carriage, a side and a reach of 0.75 arm lengths. The played presentation must also retain the correct hand’s grip while it reaches the requested carriage.

In `AutoMovieMotionPistol.manner.test.ts`, the cut halfway to `shown` checks the moving right palm and gun against the uncut presentation. The control must still align the sight without moving the trigger.

Motions still needs the mirrored and varied presentations on the changed revision. Compare sight displacement in the held eye or hip frame within 0.5% of the reference arm or leg span for that carriage. Compare shortest sight rotation including roll within 0.5° of reference and the grip diameter within 0.5% of its original size. Check trigger travel, grip depth, gaze limits, join rates and the interruption independently. No full run or independent review establishes these outcomes.

- satisfied: false

# src/templates/archery/AutoMovieMotionPistol.ts#AutoMovieMotionPistol.fire

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The same public frame and grip builders used for the presentation supply the two continuing holds in `raised`. Each grip’s approach angle belongs to its own relation. A changed primary angle must leave the support angle, the trigger clock and the direction of recoil in the sight axes unchanged. The fixed-angle launch case does not establish that independence.

`IKick.move` and `IKick.turn` now accept `IAutoMovieStagingVector3`. The two vectors appear once in the frame addition passed through `Shooting.shoot` to `Yield.give`. Their components remain independent of the mark, reach and recovery clock. The fixed peak in `AutoMovieMotionPistol.launch.test.ts` cannot establish a varying displacement or pitch. Motions needs a changed component with the same shot and acquisition times.

The four uses of `back.target` previously shared the reach alone. With scatter on the mark, recoil could start in a different frame from the one acquired at `shown`. `placeOf` now gives the sight line and all three looks the same moving `@Pistol/mark`. `sharedMoment` binds the eye and body reference time independently of `@Pistol/reach` and `@Pistol/tolerance`. `src/internal/statement/sharedNumber.ts` leaves a literal reach in metres, as read by the repeated-shot case in `AutoMovieMotionPistol.test.ts`.

`fire` uses `placeOf` in aim mode. `raised` holds the primary hand from `begin`, joins the support at the one sight arrival and uses `Reach.bring` for the eye position through recovery. `shown` aliases that arrival, which also starts `Shooting.shoot`. The index pose ends at the start of the shot. `comes` counts `meets` from `shown` using the supplied trigger arrival once. Both the last zero key of `Posture.play` and the trigger passed to `Shooting.shoot` name `meets`. The two declarations no longer depend on the internal name of the drive. When a mark is present, `Attention.attend` brings both eyes and the head to it together. Motions must migrate the eye, gaze and trigger assertions in `AutoMovieMotionPistol.test.ts` and compare both sides of contact, including contact coincident with presentation.

`src/internal/shooting/triggerDrawn.ts` gives the index pad, trigger face, travel and return to `Contact.drive` inside `AutoMovieMotionShooting.ts`. Contact follows `meets`, full travel coincides with `break` and the return takes `releases`. The lock interval starts at `break`. At `launch` the sight hold and any shot grips end. A stated departure calls `Strike.send` for speed or arrival. With no shots the trigger, kick and recovery still run.

`Yield.give` adds the authored translation and rotation in the sight target axes from launch, peaks after `rises` and returns without a plateau. In parallel, `returned` calls `Reach.bring` for the recovery. Its arrival determines the shot’s `end`, independently of the kick duration. The final reach begins there, takes `stays` to arrive and remains open. The outer group aliases `break`, `launch` and `end` and cuts the nested actions together through `until`.

`AutoMovieMotionPistol.test.ts` reads that the shot is called once the sights are there, that the pistol is kicked and returns to the same mark and that one sight line serves both. `AutoMovieMotionPistol.bodies.test.ts` mirrors a shot between the hands, `AutoMovieMotionPistol.launch.test.ts` checks the launch of a bullet, the kick and the return, and `AutoMovieMotionPistol.manner.test.ts` varies the aim, break, lock and recovery times through `checkVaried`.

Earlier CI ran 15 cases in the four cited Motions test files. 10 passed, 3 failed and 2 did not finish. The wrist-reach and mirrored firing cases failed. Both carry and fire under a manner reached the 240 s step limit without a verdict. The palm-reach case passed. The launch case also failed.

`AutoMovieMotionPistol.manner.test.ts` now supplies `stood` and `AutoMovieMotionPistol.launch.test.ts` checks the actor, grip, sight and muzzle at `shown`, `break`, `launch` and `end`. Earlier CI failed the mirrored firing and launch cases and left the manner playback unfinished. Motions and Kinematics still need the complete playback through recoil and recovery, including the ordered events and one-sided rates.

The empty-shot control in `AutoMovieMotionPistol.bodies.test.ts` checks each hand through `shown`, `break`, `launch` and `end` at 0.6, 0.9, 0.91 and 1.23 s, then compares recoil and return with the acquired sight position. The distinct shot and varied timing cases remain required. Earlier CI reported Pistol failures and did not establish a result for every manner case.

The supporting grip and opening fingers now reference the sight arrival that starts the shot. `AutoMovieMotionPistol.test.ts` checks both references under occurrence draws. `AutoMovieMotionPistol.manner.test.ts` checks the primary hold from the start, the support from `shown` and both intervals through the end of staging. It reads the active relations on each side of `shown`, `break`, `launch` and `end`. The changed tests and the staged shots in `firearmCases.ts` await execution and review.

The staged `fired` case separates the 0.6 s presentation, 0.3 s break and 0.32 s recovery. The trigger’s meeting and release take 0.1 and 0.15 s respectively. Presentation alone cannot establish either trigger interval.

In `AutoMovieMotionPistol.manner.test.ts`, the interrupted presentation stops before `shown`. The break and launch clocks must survive, and the second gun must still break, fire and recover.

The innermost `Pistol` group is the `way` containing the sight approach, shot and final hold. Its occurrence owns the forward shift when the reach varies. `raised` gives the target to the sight approach. The kick uses it as its reference frame and the recovery and final hold take it through `Reach.bring`. Motions still needs to compare the target at the four distinct observation times on a moving mark with one drawn local offset.

The reach has its own identity even when its distribution matches a separate input. A new occurrence of the act must have its own draw. Motions still needs a seeded comparison of the sight distance at presentation, the origin of recoil and the two returns to the mark across separate occurrences. The existing arrival and gaze controls only address timing.

For the shot, compare recovered sight and muzzle origins in the aim frame within 0.5% of the original sight-to-muzzle span, full rotations within 0.5° and the span itself within 0.5% of its original size. Trigger travel, launch speed, ordered events and both sides of each recoil and recovery join require separate observations. No same-revision review or full suite covers these paths.

- satisfied: false
