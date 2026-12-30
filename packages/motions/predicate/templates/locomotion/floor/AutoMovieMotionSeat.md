# src/templates/locomotion/floor/AutoMovieMotionSeat.ts#AutoMovieMotionSeat.sit

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`AutoMovieMotionSeat.ts` supplies one seat site to `onWay` and the contact at `sits`. The compiler blends the held starting site and `on` with the declared complement of `lowerShare` and `lowerShare`. `Passage.course` balances from `begin` to `lowers`, aims the chest by `lowerLean` in the standing frame, then uses `leans` in the seat frame. The seat approaches from `lowers` and bears from `sits`. `feet` supplies the four foot contacts. On interruption `Contact.bear` reuses their exact frames and holds from `until` to `@Passage/sits`. `floorSupports.test.ts` checks a 0.4 seat share, its 0.6 complement and both chest goals. The held seat, chest and footing use `@Passage/begin`. `@Passage/seatCut` gives the interrupted descent and the replacement footing the same cut, leaving the planned `sits` unchanged.

`floorSupports.test.ts` reads that both feet bear throughout, the seat from sitting on, the lean and a cut descent. `AutoMovieMotionSeat.bodies.test.ts` plays `sit` onto two seat heights and interrupted, and `AutoMovieMotionFloor.manner.test.ts` varies `lowers`.

An earlier local play at 0.42 m reported an acceleration limit. Owner: Motions and Kinematics owners. Repair: locate the limiting movement and repeat the seat-height cases.

`AutoMovieMotionFloor.manner.test.ts` checks the root, seat, heels and toe pads on both sides of the handover. Earlier CI predates this comparison. The changed test remains unverified.

Earlier CI ran 19 cases in the three cited Motions test files. 12 passed, 5 failed and 2 did not finish. The transfers at 0.42 and 0.5 m, the cuts at 0.2 and 0.6 s during descent and the varied stool transfer failed. The floor pauses and one-knee rest in the shared manner file did not finish.

`AutoMovieMotionSeat.bodies.test.ts` checks the incoming vertical speed at `sits` and requires the seat to be stationary on the stool immediately afterwards. Missing proof: earlier errors interrupted playback before the new assertions. Motions and Kinematics must pass the two transitions.

`AutoMovieMotionSeat.bodies.test.ts` compares an uninterrupted descent with a cut at 0.6 s. It checks the four original pad frames and holds in `footing`, the start at the cut and the end at `@Passage/sits`. Changing the seat share must leave every other goal and relation intact. The interruption play checks the active contacts on both sides of the cut. The independent four-pad acceleration and reserve control is in `packages/kinematics/src/services/AutoMovieKinematicsMassSupport.test.ts`. `floorSupports.test.ts` now names both endpoints of the leg measure directly for the chest targets. These changes remain unverified.

The earlier selection passed the downward normal and four standing patches near the rear edge. These fixture controls do not exercise the seat share or the cut. The foot contacts in `way` must hand over to `footing/way/bears0` through `bears3` from the cut until `sits`. The descent and the temporary `Contact.bear` now take the same four frames and holds from a single `feet` declaration. `AutoMovieMotionSeat.bodies.test.ts` checks reference identity, the change of contact owner at 0.2 and 0.6 s and all four releases at the planned 1.4 s arrival. Neither height, the handover nor varied lowering has a matching result for these changes.

Sharing a frame object alone does not share occurrence draws between statements. `sharedFrame` now names a variable support `@Passage/seat` unless it already has an authored name. The held-site blend, hip and chest goals and seat contact read the same numeric inputs while evaluating a moving support at their own instants. Motions still needs the two heights and interrupted descent with that binding. The original foot contacts and `footing` cut remain unchanged.

For the lowering pose compare the seat site in the chair’s frame against the declared blend. Use the rest pelvis width for the 0.5% displacement and dimension limits and 0.5° for full rotation. At the cut compare the four carried foot sites against their own rest sole lengths. Check seat acquisition and the replacement footing interval independently.

`sit` passes `lowerShare` through `sharedNumber` at `@Passage/lowerShare`. The compiler uses that share and its complement for the intermediate position. `sized.of` gives each of the lowering and seated leans its own leg-length expression. Motions still needs the two resulting poses compared for independent draws during a moving descent.

`standingAt` supplies the named course beginning without reading the structure of the start. Motions still needs the original foot and seat frames compared through the lowering beat on moving support.

- satisfied: false

# src/templates/locomotion/floor/AutoMovieMotionSeat.ts#AutoMovieMotionSeat.rise

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`AutoMovieMotionSeat.ts` places the chest by `gatherLean` relative to `on` at `gathers`. The seated hold ends and balance begins at that same beat. `underFeet` references the starting soles for `riseLean` at `rises` and for the centered hips and chest at `stands`. `bendsOf` supplies the straight knees. Each `Passage.course` beat takes its own authored duration from the preceding beat. The four contacts from `feet` continue throughout the course and end at a cut. There is no replacement footing on the rise. `standingAt` binds the starting observation to `@Passage/begin`. The sole midpoint for the chest and hips and all four foot contacts then refer to the same pose.

`floorSupports.test.ts` reads that the seat bears until the body has gathered itself and the feet throughout. `AutoMovieMotionSeat.bodies.test.ts` plays `rise` from two seat heights, and `AutoMovieMotionFloor.manner.test.ts` varies `gathers`.

The shared sit-and-rise play at 0.42 m reported an acceleration limit on earlier local changes. The available result does not isolate the rise.

`AutoMovieMotionFloor.manner.test.ts` checks the root, seat, heels and toe pads on both sides of the handover. Earlier CI predates this comparison. The changed test remains unverified.

Earlier CI ran 19 cases in the three cited Motions test files. 12 passed, 5 failed and 2 did not finish. The transfers at 0.42 and 0.5 m, the cuts at 0.2 and 0.6 s during descent and the varied stool transfer failed. The floor pauses and one-knee rest in the shared manner file did not finish.

At `rises/gathers` in `AutoMovieMotionSeat.bodies.test.ts`, `assertSupportRate` checks the seat is stationary before unloading and does not move down into the stool on release. Missing proof: Motions and Kinematics must resolve the failed sit and rise cases and verify both heights.

`AutoMovieMotionSeat.bodies.test.ts` checks all three authored durations and the change from the seat frame to the frame between the feet. The two stool heights require seat and foot contacts at the handover, only feet after `gathers`, and one-sided rates at the moving joins. The rise interrupted at 1.7 s in `AutoMovieMotionSeat.bodies.test.ts` follows an actual sit. The seat must have released at 1.55 s, all four pad contacts must end at the cut and the original standing cue must stay at 2.2 s. `floorSupports.test.ts` changes gathering and rising lean separately, checks the shift from seat to both standing soles, and binds each of three equal looking duration draws by identity. These changes remain unverified.

The earlier Seat selection covered the seat normal and the location of the pads only. It did not pass through `gathers`. The rise check now also requires one release event for every pad at 1.7 s and continuity of all joint and link speeds across cancellation. The transfer off the seat still needs both stool heights, the independently varied gathering time and this interruption.

The seat contact and the gathering chest goal take the same `sharedFrame` declaration. `@Passage/seat` belongs to this course occurrence, so another rise can vary independently. A pre-existing sharing name passes through. The later chest goals still use the starting soles. Motions needs the shared support and release at `gathers` checked together with the two heights and moving cut.

Compare the seated frame before `gathers` against the chair and the final trunk against the original sole midpoint. Use rest pelvis width and trunk length respectively for the 0.5% position and size limits, and 0.5° for shortest rotation including twist. The unseating event, knee goals and balance onset each keep their own criteria.

`rise` passes `gatherLean` and `riseLean` independently to `sized.of` with the same leg span. Motions still needs separate values at gathering and seat release compared with the standing chest and the loaded feet.

`standingAt` now supplies `@Passage/begin` directly for the initial seat and chest. Motions still needs the held soles compared at the first forward weight shift with a delayed beginning.

- satisfied: false
