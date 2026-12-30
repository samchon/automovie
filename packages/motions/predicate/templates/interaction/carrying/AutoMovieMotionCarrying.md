# src/templates/interaction/carrying/AutoMovieMotionCarrying.ts#AutoMovieMotionCarrying.slideOnSurface

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The `Contact.slide` consumer shares variable surface and moving frames between its relation and course. Separate grips keep their array addresses. In `AutoMovieMotionCarrying.test.ts`, check the sliding site in the surface axes within 0.5% of the track length and constrained rotation within 0.5°. Friction, bearing and cut events need independent results. No current run establishes them.

`facing` reverses the load site once. `Contact.slide` uses the same pair for its relation and the path, including the supplied friction and load. `standing` leaves the outer `borne` declarations responsible for support. `holding` keeps each grip until `way/slides/end`. Motions must compare relative slip and orientation at a moving cut while distinguishing the released grips from the outer support.

Composes a `Contact.slide` of the load along the authored way from the begin, with `Contact.hold` grips to the end, and ends with the slide. Surface, way, duration and stance are inputs, and turning the load's site to face the surface is fixed assembly.

`AutoMovieMotionCarrying.test.ts` plays two holders and empty `grips`, a stated `stance`, and reads through `staging.loads` at mid-slide that a weight `share` with no `friction` puts the whole weight on the surface, against a `friction` of 0.4 or a zero force, where the loads are unknown. `AutoMovieMotionCarrying.manner.test.ts` varies the slide time through `checkVaried` (both seeds, fresh replay, two table rows) and checks surface contact and grip.

Earlier CI passed all 16 cases in the two cited Motions test files. The current revision remains unverified.

The slide previously passed in a selection with three passes and two failures. Motions still needs all contact joins and both cited files to pass.

The varied slide checks the holder’s tip and both load faces at the transition to rest. The continuing support and the end of the grip must agree with the drawn end. The new checks have no run yet.

In `carryingCases.ts` the load starts at `right pushes/contact` and travels 0.15 m along the table in one second. The two pushing hands are separate acts. The slide must retain table support when they leave.

In `AutoMovieMotionCarrying.manner.test.ts`, the mid-slide cut compares the incoming tip and load velocities and the surface contacts against the original slide. The second load must finish its slide on the surface.

- satisfied: false

# src/templates/interaction/carrying/AutoMovieMotionCarrying.ts#AutoMovieMotionCarrying.turn

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The turn and grip clocks meet at `turns/end`. Check the turned load against the pivot and grip frame to 0.5% of the pivot-to-grip radius and 0.5° including twist. `AutoMovieMotionCarrying.manner.test.ts` must distinguish the actual cut from the planned end and preserve both incoming rates. Current joint playback is unverified.

`act` puts the cut on `way`. Spreading the remaining start fields into `Passage.turn` also gave its inner group the same `until`, so a drawn cut offset could be read again independently of the grips. Keep the cut on the outer movement alone. `holding` ties each `Contact.hold` to the same `end` that names `way/turns/end`. Motions must compare a cut mid-turn with the uninterrupted pivot, including the held frame, grip events and both angular rates.

Composes a `Passage.turn` on the bearing ends from the begin with the grips held to its end. Facing, pivots, time, `approach` and grips are inputs and nothing is computed from them.

`AutoMovieMotionCarrying.test.ts` plays mid-turn motion, the target facing, one and two holders, empty `grips` and a delayed `approach` with the same deadline. `AutoMovieMotionCarrying.manner.test.ts` varies the turning time through `checkVaried` and checks facing and the load's distance from the trunk.

Earlier CI passed all 16 cases in the two cited Motions test files. The current revision remains unverified.

The delayed turn moved planted foot0 at 5.72 mm/s. The case previously passed in the eight-case selection. `AutoMovieMotionCarrying.test.ts:287-320` checks the postponed approach from both sides at 0.5 s and the unchanged deadline at 1 s. Motions still needs the remaining turn and manner checks on this revision.

The varied turn checks all four pivot feet, the trunk and the load as the standing act takes over at the drawn finish. The new checks have no run yet.

`AutoMovieMotionCarrying.manner.test.ts` now uses the declared 0.5° spread for the load’s 12° facing instead of 0.51°. The load and all four pivot feet still need the same passing handover into the standing hold.

In `AutoMovieMotionCarrying.manner.test.ts`, halfway through the turn the holder and load must keep their incoming rotation. The control checks that the second load still turns with its holder.

- satisfied: false

# src/templates/interaction/carrying/AutoMovieMotionCarrying.ts#AutoMovieMotionCarrying.carry

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`Passage.steps` owns the walking clock. If `keeps` arrives on the final step, `Reach.bring` retains its wish at coincidence. Check the load’s position in the holder frame within 0.5% of the load extent and its full attitude within 0.5°. Neither replaces the grip and foot contact checks in `AutoMovieMotionCarrying.test.ts`. The current result is unknown.

`holding` gives each grip the outer `end` as its release. `brought` sends the arrival target to `Reach.bring` as a point at `walks/end`, whereas `keeps` has its own approach and stays until `end`. Neither computes a footfall. A change to the last pass must move the arrival and all releases together. The remaining comparison covers the load’s relative attitude, the grips and foot rates at that join.

Composes a `Passage.steps` with the grips to its end, an `arrival` place due at the steps' end and a `keeps` place held to the end. Steps, grips and places are authored, and `null` omits its statement without supplying a value.

`AutoMovieMotionCarrying.test.ts` plays `arrival` and `keeps` both ways with one or two holders, and a stance stated in `arrival` that is met. `AutoMovieMotionCarrying.manner.test.ts` varies when the kept attitude is reached through `checkVaried` and checks that attitude and the load's travel.

Earlier CI passed all 16 cases in the two cited Motions test files. The current revision remains unverified.

The walking cases previously passed with an external grip and a stance in `keeps`. The varied walk differed on fresh replay. Kinematics must restore exact replay and Motions must pass both files.

The walking test names ten support intervals over 3.5 s, checks each change from both sides and distinguishes the external grip from the single grip of the act. With two holders, the helper must stay on the underside during the walk and at the arrival. The new checks have no run yet.

The varied load check now measures the shortest angle from the level orientation within 0.5°. A difference of 0.0001 in the quaternion scalar could admit more than a degree. The new angle bound and the walking support changes need a common run.

In `AutoMovieMotionCarrying.manner.test.ts`, the walking cut precedes `way/keeps/arrival`. It checks the moving holder and load against the uncut walk and keeps the second walker’s support intervals.

- satisfied: false

# src/templates/interaction/carrying/AutoMovieMotionCarrying.ts#AutoMovieMotionCarrying.carryHang

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`Contact.bear` and `Passage.steps` supply alternative movement clocks. The selected `moves/end` terminates every load independently of list omissions. In `AutoMovieMotionCarrying.manner.test.ts` compare each hanging site within 0.5% of its own suspension length and each constrained turn within 0.5°. A free pendulum axis has no fixed angular target. Playback of the combined options is unverified.

The movement branch owns `moves/end`. Each load keeps its own array index for the optional `Contact.hold`, `Reach.bring` and `Posture.show`. Omitting a limb or target cannot transfer its timing to another load. Playback still needs to establish which load follows each grip on the standing and stepping branches, including a cut during approach.

Composes a `Contact.bear` or a `Passage.steps` with each load's grip, place and limb posture, all to the end of that movement. Every grip, place, limb and movement is an input, and `null` omits its statement.

`AutoMovieMotionCarrying.test.ts` plays both `moves` variants, places, limbs, `grip: null` and a stance stated in a place that is met. `AutoMovieMotionCarrying.manner.test.ts` varies the standing time and the load's arrival through `checkVaried` and checks placement and grip.

Earlier CI passed all 16 cases in the two cited Motions test files. The current revision remains unverified.

The walking controls previously passed. The varied walk differed on fresh replay. Kinematics must restore exact replay and Motions must pass both files.

The walking case checks the same ten foot contacts and the uninterrupted load grip. In the standing case with a null grip the external relation must be the only one holding the load. The varied cases check both sides of placement. The new checks have no run yet.

The walking form now checks the full orientation of the load within half a degree while the holder walks. The standing form exercises a different bearing declaration, so its result cannot cover this moving grip.

In `AutoMovieMotionCarrying.manner.test.ts`, the hanging load uses its own `way/places0/arrival`. The interruption halfway there must leave the other walker and its load on their original schedule.

- satisfied: false
