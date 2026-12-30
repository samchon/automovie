# src/templates/activity/striking/AutoMovieMotionStriking.ts#AutoMovieMotionStriking.blow

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`AutoMovieMotionStriking.ts` delegates to `internal/statement/delivered.ts`. The optional `Passage.course` starts at `begin`. An empty grip list selects `Strike.strike`, otherwise `Strike.swing` receives the ordered grips and `holds`. The hit supplies `turn`, `contact` and its end as `finish`. `brought` keeps each raised end at its own place through the public `end`. `returned` starts the returns at `finish` and binds `end` to their latest arrival or `finish` alone. The strike receives the cut while the supporting course stays outside `way`. `@Striking/cut` shares a drawn interruption between the hit and the group of raises and returns. A cut already bound by `exchange` keeps that outer name.

`AutoMovieMotionStriking.test.ts` plays bare and held blows with a `goes` course, compiled bearings, stated `balanced`, `root`, `named`, `free` and `approach` met at contact, and a swivel head with and without `hold`. `AutoMovieMotionStriking.manner.test.ts` varies the preparation, delivery, finish and return through `checkVaried` (both seeds, fresh replay, two table rows) and reads target, speed at contact and return.

A joint windup now checks each joint on the way back. The place windup crosses its target at 1 m/s on both sides. `assertActJoins` checks the order of the turn, contact, finish and return and compares their rates with playback. All 18 cases passed in earlier checks. A later selection of both files after the shared join change exited successfully.

`Strike.strike` and `Strike.swing` now bind a variable tip and target by role. Motions must compare the windup and impact frames against the same authored sites, check each grip through its stated release and compare rates across a moving cut. The earlier runs do not cover these bindings.

Compare the final striking site at windup, contact and follow-through in the corresponding target frame. Use 0.5% of the undeformed weapon reach or striking limb span for displacement and span error. Require the shortest rotation including twist within 0.5° and apply the authored contact speed separately.

- satisfied: false

# src/templates/activity/striking/AutoMovieMotionStriking.ts#AutoMovieMotionStriking.guard

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`AutoMovieMotionStriking.ts` uses `meets` to declare `arrival` from `begin` and, for a finite dwell, `end` from `arrival`. Each `"guard"` raise goes through `brought` to `Reach.bring` with the same arrival reference as `Reach.look`, the stance target and the start of `Posture.layOver`. Look and raise approaches begin at `begin`. A literal zero dwell gives those simultaneous goals a point window. A separately timed hand still follows its target from its own arrival until the common end. `null` leaves the hold open. The optional `Passage.course` and `borne` contacts remain outside the group cut by `until`.

`AutoMovieMotionStriking.test.ts` plays a `goes` beat with a moving target, a guard kept between a moving opponent and a goal, finite and `null` `lasts`, `sways` at their quarter and three-quarter extremes, `looks` within the stated 1 and 1.5 degrees and a stated `stance`. `AutoMovieMotionStriking.manner.test.ts` varies `arrives` and `lasts` through `checkVaried`.

The look begins before the guard arrives. Its arrival and the sway's start follow the guard's arrival in the event list. The guard, swayer and watcher rest on both sides of arrival. All 18 cases passed in earlier checks. A later selection of both files after the shared join change exited successfully.

Those runs predate the jab correction. Two equal requested durations can move independently, and repeating a draw per occurrence can move the raised hand off the guard beat. Motions must bind a simultaneous raise to `arrival` once, give it a point goal for zero dwell and preserve a separately timed raise through the guard's end. The guard, gaze, both leads of the jab and the blade and court consumers need matching playback and review.

`IGuard.IRaise.arrives` now accepts `"guard"`. `guard` passes `@Striking/arrival` to `Reach.bring` for that choice and preserves an independent raise’s own timing. `AutoMovieMotionStriking.test.ts` checks the declaration identity of two occurrence draws with the same settings and contrasts an earlier hand with the on-beat hand and gaze at zero dwell. `AutoMovieMotionStriking.manner.test.ts` compares the tip on both sides of arrival and release. The migrated callers in `fightAct.ts`, `bladeAct.ts`, `bladeCases.ts` and `courtCases.ts` lack a run with these controls.

In `AutoMovieMotionStriking.manner.test.ts`, the cut halfway to `arrival` checks the incoming tip motion against the uninterrupted raise. The companion hand must still reach the guard and keep its mark.

`strikeCases.test.ts` traces the lead palm in the out-of-reach punch and the chain from `goes/guard` to `blow/begin` or `chain1/begin`. Both names denote the same beat. The other hand stays up indefinitely or leaves at `chain2/begin`. In `AutoMovieMotionStriking.test.ts` the hand and gaze must each have a met goal at the shared instant, or across a full 0.25 s when only the blow is delayed. Cutting an open guard during its raise must preserve the bearing and prevent the later sway. These declarations and playback checks await execution.

`AutoMovieMotionReach.ts` passes both `bring` and `look` through `atArrival`. For a deferred dwell the guard supplies the named end once. `internal/statement/goalInterval.ts` gives the two child goals an interval with `atCoincidence` set to `"moment"`. An exact tie at compilation retains the arrival goal without shortening a hand that arrived earlier. A literal zero on the guard beat remains a point, and an open guard has no coincidence option. Neither the sway nor the bearing is a goal interval. Motions still needs the drawn zero, tied release, early raise and positive dwell in the guard and jab plays. The cited results predate this path.

Where the named guard release resolves to arrival, `goalInterval` in the reach primitives retains a moment. Compare each raised end with its own target in the target’s axes, using 0.5% of the raised limb or shield span for displacement and dimension error. Bound full rotations by 0.5° and use a direction alone for an aim with free twist. A zero dwell must still preserve the arrival event and any earlier hand approach.

- satisfied: false

# src/templates/activity/striking/AutoMovieMotionStriking.ts#AutoMovieMotionStriking.defend

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`AutoMovieMotionStriking.ts` starts the optional `Passage.course` and each `Reach.bring` answer at `read`. The answers approach the shared `arrival`. `contact` aliases the attack independently of `arrival`, allowing a late defence. `leaves` follows `contact` by the stated hold. `returned` starts all returns there and bounds `end` by their arrivals. The cut interrupts the pose, answers and returns while `borne` and the course keep their planned supports.

`AutoMovieMotionStriking.test.ts` checks that a defence sets out after reading, is there when the attack comes and goes back, and plays `goes` null and a course and a `stance` with compiled bearings. `AutoMovieMotionStriking.manner.test.ts` varies `reads`, `arrives`, `lasts` and the return through `checkVaried` while an attack keeps its moment.

The response test orders the defence against the attack and measures the tip at rest on both sides of the response beats. All 18 cases passed in earlier checks. A later selection of both files after the shared join change exited successfully.

The earlier response play predates the change to named release goals in `Reach.bring`. Motions needs both an early and a late response against the same attack clock, with interruption while an answer is moving. The support course and the attack’s own contact must retain their clocks.

Compare the answering site with the moving attack frame at the authored `arrival` and at `contact`, retaining the intended offset of a slip. Bound displacement and size error by 0.5% of the defending limb or shield’s rest span and full rotation error by 0.5°. An answer after contact remains late regardless of spatial agreement.

- satisfied: false

# src/templates/activity/striking/AutoMovieMotionStriking.ts#AutoMovieMotionStriking.exchange

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`AutoMovieMotionStriking.ts` uses the separate `StrikingExchange` label so nested `blow` and `defend` declarations resolve the enclosing names. The first `set` follows `begin` and every later one follows the preceding `contact` by its own `when`. A blow and its ordered answers start from the same `set`. Each answer references that blow’s contact alias and a turn with no answers adds no defence. The final blow supplies `end`. Both blows and answers are lasting children outside the exchange’s `way`. The same turn supplies the `set` delay, blow and answers. The exchange binds the varying parts of `until` with `sharedMoment` under `@StrikingExchange/cut` and forwards the reference to each child. Each child cuts its own motion while preserving its support declarations.

`AutoMovieMotionStriking.test.ts` checks the moments of two blows and an answer against the authored delays, the ends' places at them and an answering stance's bearing. `AutoMovieMotionStriking.manner.test.ts` varies when two blows set out through `checkVaried` and reads their durations and contacts.

The second blow receives an answer under a manner. Both files check the order of the answering and attacking beats. All 18 cases passed in earlier checks. A later selection of both files after the shared join change exited successfully.

The earlier plays do not establish a moving interruption. Motions needs the incoming rates and planned contacts compared with the uncut exchange, including a cut between blows, one during a response and the later state of every support and grip.

For every turn compare each attacker and defender in the corresponding contact frame against that turn’s independent blow and response. Use the individual striking and answering spans as the 0.5% position and size references and 0.5° for full rotation. Reversing contact order or losing a moving return is a separate failure.

- satisfied: false
