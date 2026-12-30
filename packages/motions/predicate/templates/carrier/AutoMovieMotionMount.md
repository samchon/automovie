# src/templates/carrier/AutoMovieMotionMount.ts#AutoMovieMotionMount.mount

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`IAstride.passes` now accepts staging numbers on every axis of both `IPassed` positions, including when a caller names the common input type directly. Motions must keep the independent numeric crossing measurements in `AutoMovieMotionMount.test.ts` on the literal fixture and exercise varying shares through the public input.

Previously the hip goal and step contact could read different offsets for a scattered step. `mount` now gives `raisedOf` and the contact the same `@Mount/step` frame. `src/internal/statement/sharedFrame.ts` also supplies `@Mount/seat` to the seat contact, hip axes and both passing poses. An explicit sharing name survives. The two frames move with their own carriers. `freeFootAt` passes each axis through `sized.place` with the rider’s rest leg span. The signed lateral share, height, advance and clearance may vary independently. The fixed step and bench cases below cannot prove these relationships with scatter.

`mount` starts `Passage.course` at `begin` and exposes each beat by a zero offset to `way/goes`. Each duration enters the course once. The holds approach from `begin` and remain from `holds` onward. Without a step the near heel and toe pads stay down, the far foot leaves at `holds` and balance continues. With a step the near foot leaves and the initial balance interval ends at `holds`. The step takes support at `steps` as the far foot releases. `raisedOf` places the hips over the step in the seat axes with the near knee straight at `rises`.

`freeFootAt` states the far sole’s `behind` and `over` places in seat axes. `src/internal/whole-body/limbsOf.ts` expresses the three offsets in leg lengths and `sum` applies the side sign. `legSet` resolves the body’s part names for the upper leg, lower leg and foot. `Reach.apart` lets only that set yield to the named mount from `holds` or `rises` until `planted`. The far foot rests from `planted`, when the seat approach begins. The seat joins at `seated`, also the course end. The continuing holds and seat stay in the cuttable `way`.

`AutoMovieMotionMount.test.ts` reads beat order, the required step beats, the hips over the step with a straight standing knee, the passing foot's places from either side, the seat bound scaled by leg length and the free leg's clearance. `AutoMovieMotionMount.manner.test.ts` varies the durations of a mount without a step through `checkVaried` (both seeds, fresh replay, two table rows) and checks the seat and soles.

Earlier CI ran 10 cases in the two cited Motions test files. 8 passed and 2 failed. The mounting and dismounting cases with varied beat durations both failed. The mounting case reported clearance and acceleration errors.

The earlier fixture placed the free foot hull away from the sole. The two hull cases and both starting poses were among the 12 controls that passed. `AutoMovieMotionMount.manner.test.ts` now plays a complete round trip with a step. It checks the near sole at `steps`, the far sole at `planted` and both at 0.16 m when the seat reaches 0.74 m. Motions still needs to pass this new playback, the varied mount without a step and the full suite.

The standing and astride capsule controls now live with `placeRider` under `internal/test/staging`. Their sole heights do not establish clearance during a step up. The Mount failures reported in earlier CI leave the traversals open.

`ridingCases.ts` mounts a motorcycle without a step and a horse using the left stirrup. The right sole has a projected ground target in the former and a stirrup in the latter. Both ascents and their clearance remain unverified.

In `AutoMovieMotionMount.manner.test.ts`, the cut from `behind` to `over` catches the right sole crossing the bench. The other rider must still reach the seat and set the foot down.

Motions needs both side assignments on the bench and staged mounts with the same offsets. Compare the far sole and hip positions in seat axes within 0.5% of the rider’s rest hip-to-sole span, full rotations within 0.5° of reference and span change within 0.5%. Measure the authored clearance independently throughout the crossing. The earlier fixture controls cannot establish the moving rates, contact order or cancellation of later joins. Full playback and independent review remain open.

- satisfied: false

# src/templates/carrier/AutoMovieMotionMount.ts#AutoMovieMotionMount.dismount

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`IDismount` uses the same `IAstride.passes` declaration as the ascent. `freeFootAt` reads `over` before `behind` on descent. Motions must compare those crossings in reverse order with distinct varied heights while checking the independently authored landing projections.

`dismount` previously copied a varying saddle into several statements without naming its draws. `sharedFrame` now keeps `@Mount/seat` for the seated contact, the two crossing poses, the raised attitude and each projection. `@Mount/step` ties the hip origin to the step that bears the rider. `@Mount/out` is one lateral share for both soles and the final hip projection. The three forward shares stay separate. For two landings, `src/internal/statement/sharedDirections.ts` binds each variable component of the common `footHold` before the two joins. A single landing keeps the supplied directions directly. Motions still needs a moving saddle with two different advances and one varied lateral share.

`dismount` gives `Passage.course` a seat and far-foot rest from `begin` to `rises`. With a step, `raisedOf` requests a straight near knee over that support. Otherwise the near heel and toe pads retain their original footholds. The far sole visits `over` then `behind` through `freeFootAt`. `Reach.apart` uses `legSet` for the yielding leg and enforces the requested margin against the mount from `rises` to `down`. All transitions reference the course beats, including the zero-offset public aliases.

`beside` offsets the seat frame by the signed lateral and forward leg shares, then declares a projection onto the supplied bodies. `lands` places the far sole there at `down`. A step releases at `down` and the near sole arrives at its separate projection at `lands`. Without a step there is no second landing. The last landing ends the handholds, starts balance and sets the hips out for their own projection at `stands`. Both knees request zero flexion. The ground contacts continue beyond `end` unless `until` cuts `way`.

`AutoMovieMotionMount.test.ts` reads beat order, the required landing beat, the hips over the step, the passing foot's places, the landing foot's bounds and the order of who stands last. `AutoMovieMotionMount.manner.test.ts` varies the durations of a dismount without a step through `checkVaried` and checks both soles.

Earlier CI ran 10 cases in the two cited Motions test files. 8 passed and 2 failed. The mounting and dismounting cases with varied beat durations both failed. The dismount reported support and acceleration errors.

The former astride start missed the handhold by 425 mm and left the heel 3 mm above the ground. The starting poses are checked to 1 mm in `internal/test/staging/placeRider.test.ts`. These controls previously passed. The new round trip compares both sides of the transfer from the seat through `down` and `lands` to `stands`, and checks the order in which the soles return to ground height. Motions still needs to pass this playback, the varied dismount without a step and the full suite.

The bench and handhold checks for both starting riders moved with the fixture. `AutoMovieMotionMount.manner.test.ts` still consumes each astride pose in the varied dismount and plays the step down after mounting. A clean starting sweep cannot resolve the Mount failures reported in earlier CI.

In `ridingCases.ts` the named `holds on/end` starts the dismount. It asks for 0.42 out and opposite forward offsets of 0.12 on the landing. A replay must preserve the side assignment as well as the release of the rider’s supports.

In `AutoMovieMotionMount.manner.test.ts`, for the reverse crossing, the interruption falls between `over` and `behind`. The companion rider must still land the right sole and stand.

For each projected target, compare the returned sole and hip origins in ground axes within 0.5% of the rider’s reference leg length. Compare the full orientation with the corresponding reference within 0.5° and leg size within 0.5% of rest length. Check the clearance margin, two different release times with a step, one-sided velocities and absence of later landings after a cut separately. Motions lacks a passing same-revision round trip, all staged transfers and independent review.

- satisfied: false
