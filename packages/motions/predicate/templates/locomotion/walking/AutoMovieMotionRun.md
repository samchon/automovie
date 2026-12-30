# src/templates/locomotion/walking/AutoMovieMotionRun.ts#AutoMovieMotionRun.run

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`AutoMovieMotionRun.ts` passes `runHelpers.parts` to `Passage.course`. `leans` shifts the held root along the first declared horizontal direction. The first landing takes `first`. Each successive stride takes the opposite side. The first support consumes its full `stands`. Each later `stands` supplies half-weight expressions for the preceding `mid` and its own takeoff. With heels raised, `air` and `land` split a nonzero flight. With heels down, `land` takes `flies` directly. Occurrence draws stay distinct at the separate beats. A stride may replace the swinging arms or suppress the trunk turn. Balance ends at `leans` and the final landing remains planted unless cut. `standingAt` refers to `@Passage/begin` by default and binds a varying override as `@Passage/stood`. The first lean and the foot placements share that reference independently of the individual stride timings.

`AutoMovieMotionRun.test.ts` reads beat order, bearing parts on whole feet and in a sprint, seconds, the stated form and the first lean, checks that each of 8 and 16 strides states its timing once, varies `leans` under a manner and plays "a sprint flies from pad to pad with both feet clear of the floor".

Two earlier local selections passed 16 and 20 declaration cases respectively. A separate local playback selection reached its 43 s limit without reporting a result. The expanded join checks remain unverified.

`AutoMovieMotionRun.test.ts` checks the root, heels, toe pads and soles at the varied lean, takeoff and landing and across all three sprint steps.

Earlier CI ran 25 cases in the cited Motions test file. 17 passed, 7 failed and 1 did not finish. Both varied leans, both sprints, both one-step stops and the three-step stop on ground failed. The right-foot three-step stop without ground reached the 240 s step limit.

The sprint and manner cases in `AutoMovieMotionRun.test.ts` use `assertSupportRate` at takeoff and landing. The toe pads must be stationary on the supported side and move away from or toward the floor on the free side. At the last instant of the motion only the incoming velocity exists. Missing proof: Motions and Kinematics must resolve the flight findings and pass both sprint and manner cases.

`AutoMovieMotionRun.test.ts` reads `run` goals and intervals from the returned passage. The held first-stride direction, two pad heights in flight, heel lift, zero-duration landing and independent stride inputs are checked without calling `runHelpers`. `assertCourseJoins` also compares the returned rates with one-sided differences through the sprint. `AutoMovieMotionRun.test.ts` interrupts the flight at 0.63 s. Both feet must be clear with no active contact, and the landing and end remain at 0.69 s. The two lead sides in `AutoMovieMotionRun.test.ts` test the signed pelvic and chest headings from a separately timed stand through both takeoffs and landings. The second stride inherits, replaces or cancels the trunk turn. These changes remain unverified.

In the earlier selection the forefoot flight and four first-lean declarations passed. `runHelpers.parts` forwards the first horizontal displacement as the direction of `along`, including the zero vector. The compiler supplies the displacement in the held frame. The cut control requires all four original contacts, only the right pads after leaning and neither foot after takeoff. It checks that no contact returns at 0.69 s. Neither the declaration result nor the time-limited selection establishes clearance, pad speed or the outcome after the 0.63 s cut.

At takeoff, mid-flight and landing compare each final sole in starting coordinates. Use 0.5% of its rest length for position and size and 0.5° for full rotation. Compare the accumulated displacement at the last landing against the same extent. Ground time, flight time and one-sided landing rates have independent requirements.

In `runHelpers.parts`, `soleAt` carries each original level sole around the midpoint of the two held soles. The compiler applies the stride translation and yaw in the original body axes, matching the pivot of the heel and pad contacts. `passes` uses the resulting forward axis. `trails` blends that foot’s two endpoint frames with equal weights. Motions still needs both leads compared on a curved sprint, including the straight-to-turn transition.

The first lifting goal now starts at `leans`, when that foot releases. Each `air` goal starts at the corresponding `leaves`. Where there is no `air` beat, `land` takes that departure directly. An intervening air beat leads on into landing without a second start. Check the incoming rate on both sides of each release and compare a cut in flight with the uninterrupted sprint. These declarations do not establish that the reported acceleration or clearance errors are resolved.

`runHelpers.parts` records the landing side with each stride. `armsAt`, `lifted`, `trails` and `bearing` refer to those footfalls. Motions still needs the arm and pad sequence checked through an odd and an even number of landings on each lead.

The start of `run` now reaches the held first-stride frame through `@Passage/begin` for every default origin. Motions still needs the first lean compared for a displaced start and an independent standing reference.

`runHelpers.parts` declares both lean offsets as leg lengths. The passing sole and lifted toe pads use `@Passage/runLift`, and the heel and passing reach have separate bindings. `armBends` takes each authored arm angle at takeoff. Motions still needs separate height, reach and arm choices compared in flight and at the succeeding support.

- satisfied: false

# src/templates/locomotion/walking/AutoMovieMotionRun.ts#AutoMovieMotionRun.runAndStop

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`AutoMovieMotionRun.ts` appends `runHelpers.halted` to the stride beats in a single `Passage.course`. `slows` follows the last landing with the passing-foot goal, `closes` brings the trailing foot to the same translated and turned foothold, and `stands` restores chest orientation and balance. The three durations and intermediate height come from `halt`. The final stride selects the returning arms. Pads continue from each foot’s arrival. Heels start there for a heel strike or at `stands` for a forefoot stop. A cut before `closes` must not plant the trailing foot. Both the running and stopping declarations receive one `standingAt` observation. A drawn standing offset cannot change between the last landing and the trailing foot’s close.

`AutoMovieMotionRun.test.ts` reads beats, bearing feet and the stop second for both first feet, varies `leans` of a stopping run under a manner and plays "a run landing on the ... foot stops on both feet".

All 16 selected declaration checks for running passed in earlier local checks. A separate local playback selection reached its 43 s limit without reporting a result. The expanded join checks remain unverified.

`AutoMovieMotionRun.test.ts` calls `assertCourseJoins` for the root and both feet at the last landing, slowing, closing, standing and end.

Earlier CI ran 25 cases in the cited Motions test file. 17 passed, 7 failed and 1 did not finish. Both varied leans, both sprints, both one-step stops and the three-step stop on ground failed. The right-foot three-step stop without ground reached the 240 s step limit.

On a forefoot stop the pad contacts now continue through the halt and both heels join at `stands` on the last turned foothold. Only the arms selected for the last stride receive the hanging pose (`runHelpers.ts:193-217,248-262`). `AutoMovieMotionRun.test.ts` checks both leads and all four arm selections. Four checks failed before the repair. All 20 selected Run declaration checks passed in a subsequent run. The CI stops use heels and both arms. The two sprint cases call `run` without a halt.

The stopping cases in `AutoMovieMotionRun.test.ts` check the last landing and the other foot at `closes`. The pads of each foot must come down to rest on its own support. In an earlier run, the left-foot one-step stop without a ground body exceeded the left lower leg acceleration limit by 91381.024 degrees per second squared at 0.733934 s. This interrupted playback before the new pad checks. Missing proof: Motions and Kinematics still need a completed passing run of the one-step and three-step stops with and without the ground body.

`AutoMovieMotionRun.test.ts` moves each of four strides separately and checks the midstance and stopping frames against the starting root. It checks the arm coordinate goals, the final facing and the unbroken pad contacts for both leads through `runAndStop`. The stop play compares rates before the final standing beat. `AutoMovieMotionRun.test.ts` calls off the stopping run at the same 0.63 s flight cut. The planned 1.69 s stand must remain despite cancellation of its contacts. The complete three-step play now checks both intermediate stances and all three releases before the halt. The same signed takeoff and landing checks cover the approach to a stop, including a second stride with no chest turn even when the run states one. These changes remain unverified.

The earlier selection passed the turned and unturned chest recovery and the eight- and sixteen-stride timing and placement checks. Each `mid` uses the same half-stand expression as the next departure. `halted` uses the final stride for both footholds and its selected arms for `stands`. The interruption keeps `slows` at 0.89 s and `closes` at 1.14 s without planting the trailing foot. The last landing, closing foot and standing recovery still need the one- and three-step plays, varied lean and interrupted stop.

Measure both feet in the final turned foothold frame through `slows`, `closes` and `stands`. Limit displacement and size error to 0.5% of each original sole length and full rotation error to 0.5°. Require the trailing toe and heel to acquire contact at their own beats, including when the leading foot strikes on its pads.

The `slows` goal now uses `passes` in the final rotated `soleAt` frame. The closing contact uses the same displacement and turn in `foothold` about the midpoint of the original soles. Motions needs the two turn directions compared with the straight stop through landing, slowing and closure, including the lower-leg acceleration at the previously reported miss.

`halted` keeps the final stride’s side in contact at its own landing and plants `otherOf(last.side)` at `closes`. Motions still needs the two sides and heel arrivals compared through a curved stop for each lead.

`standingAt` supplies the same named beginning for both the stride and stop frames by default. Motions still needs the final turn and closing foot compared for a delayed start.

`runHelpers.parts` binds `@Passage/runHeight` across midstance and `slows`. `closes` uses its own staged leg share, and `stands` returns the hip target to the initial height. Motions still needs the final passing sole and hip height measured at all three beats with independent choices.

- satisfied: false
