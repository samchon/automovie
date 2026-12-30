# src/templates/locomotion/floor/AutoMovieMotionFloor.ts#AutoMovieMotionFloor.down

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`standingAt` reuses the course start for the standing pose and `sharedFrame` names one ground. This prevents separate start and surface draws at the palm and toe statements. In `AutoMovieMotionFloor.bodies.test.ts`, compare the bearing sites in floor axes within 0.5% of the corresponding limb length and held turns within 0.5°. A gap in support still fails independently. The current five-way descent remains unverified.

`internal/whole-body/timed.ts` looks up each descent position in `seconds`. An extra key such as `fold` beside `folds` previously had no consumer. Give every supplied key a reference in a scope containing only the selected way’s positions. The compiler can then report the missing beat independently of the valid timing. `floorWays.ts` assigns each palm from `folds` and each toe from its own landing in the plank. Motions must establish those boundaries under a changed timing and compare sole, palm and trunk motion through the handoff.

Composes a `Passage.course` of named positions on the way to the ground after a still beat, with bearing contacts and balance. The positions are data of the action in leg shares and joint degrees (`internal/whole-body/floorWays.ts`), and nothing is solved from a body. The author supplies `ground`, `side` and `form`. Beat times come from the chosen way unless overridden by `seconds`. `floorSupports.test.ts` checks the authored toe position on the descent and return.

`floorSupports.test.ts` reads that support passes without a gap on each way down, `AutoMovieMotionFloor.bodies.test.ts` plays `down` onto all five, once with own seconds, and `AutoMovieMotionFloor.manner.test.ts` varies the pause before sitting.

`AutoMovieMotionFloor.manner.test.ts:32-61` checks the seat, feet and root through the handover and the seat height until departure. The declarations for five postures on both sides and the two custom seat intervals previously passed local checks. The earlier selection also passed the bilateral handovers and authored toe placement (`floorSupports.test.ts:82-162`). These checks do not verify playback.

Earlier CI ran 19 cases in the three cited Motions test files. 10 passed, 5 failed and 4 did not finish. The seat and custom timing cases exceeded the chest flexion acceleration limit near 1.675 s and 2.922 s respectively. The stool transfer failed on left foot acceleration. The back and hands sequences, the floor pauses and the one-knee rest reached the 240 s step limit. The new handover checks have no integrated result.

The front and fours cases each play a descent and return. Both reached the 240 s limit in earlier CI. In a later CI run, the front case failed after 228.549 s with 29 acceleration errors and the fours case after 232.889 s with 23. Chest flexion exceeded its acceleration limit by 14,936.296 and 15,025.897 deg/s² respectively. The failures included missed contacts at `up/way/touch3` through `up/way/touch5`. The fours case also reported a root attitude discontinuity of 3.32368e-9 at 4.160795 s.

The front and fours declarations for either lead matched the CI declarations in an earlier local comparison. All 32 mirrored support intervals agreed. The first acceleration errors occurred with contacts already active. In the fours case the left and right palms were 0.13071 and 0.05753 m above the floor at `folds` (1.1 s) and 0.11010 and 0.08769 m above it at `tips` (1.5 s). `AutoMovieMotionFloor.bodies.test.ts:56-60,91-97` checks those heights against 0.001 m. The miss precedes the handover.

`AutoMovieMotionFloor.bodies.test.ts` now changes the seat offset from −0.54 to −0.57 leg lengths, checks the 0.9 s descent from palm support and compares both sides of the moving joins through the transfer to rising. All 14 `floorSupports.test.ts` controls passed. Motions still needs to verify the new played forms and complete the body cases left unfinished in earlier CI.

`internal/test/staging/placeAthlete.floor.test.ts` now owns the seated roll, straight-knee reach and toe clearance constructions for all three statures. The two custom offsets remain in `AutoMovieMotionFloor.bodies.test.ts` with a check of the played hip displacement against each stated leg share. The earlier CI report leaves body and manner cases unfinished or ambiguously identified. Neither offset can count for the other.

`floorCases.ts` enters the crawl on all fours. The `lieDown` row in `internal/test/matrix/MATRIX_ACTS.ts` instead ends on the back. A pass for either destination cannot establish the other’s contact sequence.

`AutoMovieMotionFloor.bodies.test.ts` interrupts the descent between `still` and `crouches`. The seat and hips must retain their incoming motion and no later contact of the cancelled descent may start.

- satisfied: false

# src/templates/locomotion/floor/AutoMovieMotionFloor.ts#AutoMovieMotionFloor.up

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`lay` follows the course start. `standingAt` calls `sharedMoment` to retain the separate `stood` reference for returning feet and `sharedFrame` binds the ground across transfers. Independent offsets could shift the return stance. In `AutoMovieMotionFloor.bodies.test.ts`, check local sole displacement within 0.5% of leg length and trunk rotation within 0.5°. The current contacts, rates and cut on rising remain unverified.

The opening floor beat takes `still` separately. A `seconds` entry for that beat could be ignored even though the same name exists on the public clock. Bind the overrides only to the ascending positions selected by `UP_WAYS`. `floorWays.ts` uses `lay` for the initial supports and `stood` for the returning footholds. In `plankUp`, the second toe leaves at `plank`, the first at `stepped`, and both palms stay to `folds`. Motions needs a missing-name finding for a descent-only override and both one-sided rates through each rising transfer.

Composes each way up as its own `Passage.course` of positions, contacts and balance from the moment of rising; no way down is reversed. The author supplies `side`, `ground` and `form`. The return uses its own beat times and `seconds` overrides. `floorSupports.test.ts` checks that the authored toe offset carries through both directions.

`floorSupports.test.ts` reads that each way up begins with the contacts that the way down ended with, and for `back` passes them in reverse. `AutoMovieMotionFloor.bodies.test.ts` plays `up` from all five in the same cases as `down`, and `AutoMovieMotionFloor.manner.test.ts` varies the wait before rising.

`AutoMovieMotionFloor.manner.test.ts:32-61` checks the seat, feet and root through the handover and the seat height until departure. The declarations for five postures on both sides and the two custom seat intervals previously passed local checks. The earlier selection also passed the bilateral handovers and authored toe placement (`floorSupports.test.ts:82-162`). These checks do not verify playback.

Earlier CI ran 19 cases in the three cited Motions test files. 10 passed, 5 failed and 4 did not finish. The seat and custom timing cases exceeded the chest flexion acceleration limit near 1.675 s and 2.922 s respectively. The stool transfer failed on left foot acceleration. The back and hands sequences, the floor pauses and the one-knee rest reached the 240 s step limit. The new handover checks have no integrated result.

The front and fours cases each play a descent and return. Both reached the 240 s limit in earlier CI. In a later CI run, the front case failed after 228.549 s with 29 acceleration errors and the fours case after 232.889 s with 23. Chest flexion exceeded its acceleration limit by 14,936.296 and 15,025.897 deg/s² respectively. The failures included missed contacts at `up/way/touch3` through `up/way/touch5`. The fours case also reported a root attitude discontinuity of 3.32368e-9 at 4.160795 s.

At the 2.7 s handover in the fours case both sides agreed, but the right toe was 0.108056 m below the floor. The return also lost support from 3.117063 to 3.205421 s. `AutoMovieMotionFloor.bodies.test.ts:55-60,97` checks the join and ground heights separately. Continuity alone cannot establish contact.

`AutoMovieMotionFloor.bodies.test.ts` now follows the two seat positions through the changes to palm and toe support and checks the 0.9 s rise from the crouch. It compares the event order and the rates on both sides of each interior beat. The support declarations previously passed. Motions still needs the full played return to standing for both forms and a passing suite.

The return case checks which act owns every active contact just after `up/begin` and the exact set of bearing sites for all five starts. The varied floor handover checks both palms through rising from the seat. The incomplete Floor results reported in earlier CI do not prove these checks.

`reactionCases.ts` shares the same time reference between the fall’s cut and `rises` from the back. Only the version with a rise should acquire the new contacts. The hips and neck must return to within 0.05 m of their starting positions.

`AutoMovieMotionFloor.bodies.test.ts` keeps the descent and its handoff intact, then interrupts the rise between `crouches` and `stands`. It checks the moving seat and the remaining support intervals against an uncut rise.

- satisfied: false
