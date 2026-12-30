# src/templates/activity/sport/AutoMovieMotionThrowing.ts#AutoMovieMotionThrowing.throwObject

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`AutoMovieMotionThrowing.ts` starts `Strike.launch` and the optional `Passage.course` from `begin`. `turn` and `release` alias the launch beats and `finish` aliases its end. A place target adds the launch’s `arrival`. Every guide stays joined from `begin` until its own `lets` from `turn`. The optional `Posture.show` opening starts at `release`. `returned` starts each `Reach.bring` from `finish` and derives `end` from the latest arrival or `finish` alone. The `way` cut reaches the guides, opening and returns. The launch also receives the authored interruption. `@Throwing/cut` gives the launch and the guide, opening and return group one interruption even when its reference has a drawn offset.

`AutoMovieMotionThrowing.test.ts` plays `leaves` of place and speed, `opens: null` and stated, guides, `goes` beats, returns, compiled bearings, and stated `balanced`, `root`, `named` and `free` with their goals met at release (`internal/test/staging/deliveryStand.ts`). `AutoMovieMotionFlying.manner.test.ts` varies preparation, delivery, finish, flight and return times through `checkVaried` (both seeds, fresh replay, two table rows).

`AutoMovieMotionThrowing.test.ts:26-42,76-77,80-112` checks arm and ball joins through guide release. The joint windup retains the stated angles, release at 0.9 s and target (0.2, 0.5, 2.2) at 1.5 s. The place windup checks the turn, release and target. Both use `internal/test/staging/assertThrown.ts:18-40` to compare the free ball with the held ball and the incoming tip, including the velocity from rotation of the far link. Each velocity component must agree within 0.02 m/s and each ball spin component must stay within 0.5°/s of its incoming value.

An earlier local release check missed by 0.333333 m/s. After the fitted rates were corrected, the local selection passed the seven selected throw cases, two launch cases and the varied throw.

Earlier CI passed all 10 cases in the two cited Motions test files. Those results predate the current test changes.

In an earlier run, the outgoing speed test incorrectly required 0.5 m/s vertically on both sides. The incoming tip moved at 0.245092 m/s. `IAutoMovieStagingAimFrame.velocity` gives the departing velocity. The test checks incoming grip speed against the last 10 microseconds of tip motion, checks the outgoing vector against (0, 0.5, 2) m/s within 0.1 m/s, and keeps the flight and opening checks. All 13 cases in the two files passed.

With 0.45 and 0.5 m bars, a cut halfway through the opening at 1.025 s stops the turn before 15 degrees. The released ball still follows its gravitational arc at the cut and at 1.1 s. `assertMovingCut` checks the moving tip, one-sided rates, contact membership and event order. All 17 cases in the two files passed.

A variable release site can affect both the launch constraint and the outgoing flight. The previous runs predate `Strike.launch` binding that site with `sharedFrame`. Motions needs the two grip lengths, each guide release, the moving opening cut and both kinds of launch on that implementation.

Use the projectile’s rest diameter for the 0.5% position and size limits at release, measuring in the throwing frame and then in the launch frame. Compare full projectile rotations within 0.5°, including spin about the line of flight. Keep guide releases, launch speed and destination timing as separate requirements.

- satisfied: false

# src/templates/activity/sport/AutoMovieMotionThrowing.ts#AutoMovieMotionThrowing.catchObject

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`AutoMovieMotionThrowing.ts` schedules `contact` from `begin` and uses `follows` for the closing interval, so numeric `loads` are exact. `gripped` passes those moments and the optional `leaves` after `closed` to the grips. A give begins at `contact` through `Reach.bring` and sets `end` at its arrival. Without a give, `end` is `closed`. The grip can continue after `end` and `null` leaves it open. The optional `Passage.course` and stance bearings stand outside the cut. The incoming trajectory comes from the sender. `leading` gives the stance base the approach interval for positive travel. At an immediate contact it uses the span from contact through `end`. A deferred arrival carries this choice in `atCoincidence`.

`AutoMovieMotionThrowing.test.ts` plays `goes` null and a course, `lasts` null and finite, `closes` null and closing members, `gives` null and set and a `stance` with `bearings`, and reads the compiled bearing relation (`assertRootBearing.ts`). `AutoMovieMotionFlying.manner.test.ts` varies the closing, holding and give times through `checkVaried`.

`AutoMovieMotionThrowing.test.ts:148-149` calls `assertJoined` for the arm and ball at `contact`, `closed` and `end`.

An earlier local selection skipped the two catch cases. Its ten passing cases do not verify these joins.

Earlier CI passed all 10 cases in the two cited Motions test files. Those results predate the current test changes.

The earlier run found 30.894 mm overlap when dropping a ball centred inside the solid bar. The open-ended case retains its original grip. For a 0.4 s hold the grip lies 0.06 m to the side. The test checks incoming gravity and outgoing grip motion on three axes, zero speed at 1.1 s on both sides and free fall for 0.2 s. All 13 cases in the two files passed.

The 0.45 and 0.5 m arms also meet a ball at 0.6 s without gravity. A cut at 0.75 s interrupts the give. The grip ends there, the arm is moving, and the ball continues along the draw for 0.1 s at its free velocity. `assertMovingCut` checks pose, one-sided rates, events and relations. The earlier run passed all 17 cases in both files.

The earlier give and free-flight measurements do not compare direct zero, deferred zero and positive approaches on this assembly. Motions still needs the base and all grip intervals in each case, including a give that reaches its goal exactly at release.

For the catch, measure each final gripping site against the incoming object in that object’s axes. Allow at most 0.5% of the object’s reference width for position and width error, and 0.5° for the shortest rotation of each constrained frame. Closure time and continued engagement after the give have separate checks.

- satisfied: false
