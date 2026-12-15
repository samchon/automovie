# Limb fitting and endpoint evaluation

## Cost seen in the motion profile

The [first run](https://github.com/samchon/automovie/actions/runs/49460209083) used head `83e98ebbdf` and merge `24c77dfec9`. The [second run](https://github.com/samchon/automovie/actions/runs/49462658798) used head `bb709b98b4` and merge `a45534a950`. Shard 8 was absent from the first artifact. Compare the same take indices and composition digests only.

| Matched takes | First preparation | First sampling | Second preparation | Second sampling |
| --- | ---: | ---: | ---: | ---: |
| Four rowing takes, sum | 93.763 s | 6.244 s | 88.278 s | 5.634 s |
| `volleyball:0`, 426 frames | 16.333 s | 0.517 s | 17.499 s | 0.582 s |

Preparation dominates both examples. [TakeCompute](../../gallery/src/takes/package/TakeCompute.ts) includes water, performance, costume and display work. [profileServe](../../website/build/profileServe.ts) records a phase total for each timed take and a stopped stage for a refusal. These figures establish where to investigate. They cannot assign seconds to IK or establish the speedup of a particular commit.

For the next comparison, separate admission, posed source transforms, obstacle preparation, swivel candidates, contact corrections, displayed frame reads and curve construction. Count attempts, accepted seeds, alternatives and refusals by action and side. Attribute exclusive durations once and retain the same frame count and film duration. A newly refused take supplies no completion time.

## Projection cost inside a push

In the final 20 seconds of the [first website profile](https://github.com/samchon/automovie/actions/runs/49460209138/job/152255114480), distal twist, hinged rotation error and joint projection together accounted for 29.4% of CPU self samples in `sled-and-carry` and 27.4% in `workshop`. The [second profile](https://github.com/samchon/automovie/actions/runs/49462658983/job/152263416997) at `bb709b98b4` reported 25.9% and 30.7% respectively. The four 300-second `sled-and-carry` scene timeouts showed 13.1–14.5% self time in these three functions. The inclusive path from `pushPull` through `prepareCustodyPush`, `refinePushGrip` and `fit` into `prepareHumanLimbTrackResult` occupied 78.3–83.5% of those final windows. Inclusive samples cover nested work. Adding them to the self percentages would double count it.

[Push preparation](../../packages/motions/src/internal/prepared-tracks/prepareCustodyPush.ts) evaluates support and the carrier frame at each contact. An identical handle in carrier coordinates can therefore present a different world goal or arm base. [Grip refinement](../../packages/motions/src/internal/prepared-tracks/prepare-custody-push/refinePushGrip.ts) carries accepted fits across one insertion pass. Only pending keys in a single track with identical world inputs can share the two projections described below. A cylindrical grip retry with the wrist locked changes the admissible set. Sharing results between those searches could accept an invalid grip.

The [hinged scorer](../../packages/core/src/internal/motion-kinematics/kinematicsPrepareFitHingedRotationError.ts) reads a branch's existing lower rotation when the non-distal clamp admits the same bone and all three coordinates exactly. The clamp still runs for every candidate. A changed coordinate, including signed zero, requires composition. Without a branch the distal solver already owns the same composer and neutral twist. This follows the separation of fixed joint geometry and changing targets in [Ozz at 744eb9d99f60](https://github.com/guillaumeblanc/ozz-animation/blob/744eb9d99f606eda849acb0b1204f7a3dc20bca1/src/animation/runtime/ik_two_bone_job.cc#L59-L93). The displayed demand still has to match the selected local quaternion component by component.

[Distal twist](../../packages/core/src/internal/motion-distal-twist/prepareSolveProjection.ts) scores the starting joint before handling a native box with a single permitted twist. That box has no second feasible twist. In an unseeded search, a nonnegative angular miss cannot improve by more than the tie width once the incumbent is within it. Only a strictly nearer twist can then win. The continued search keeps its original basin and crossing rule, evaluating the sine and cosine once per turning angle for both harmonics and the derivative.

For the [joint projector](../../packages/core/src/internal/motion-joint-projection/jointProjectionPrepare.ts), let `z₁ = (a+d) + i(c−b)` and `z₂ = (a−d) + i(c+b)` for the scaled bilinear matrix. The full stationary angles point along `z₁ z₂` and `conj(z₁) z₂`. An interval narrower than 180° admits only directions between its two boundary rays. Cross products can therefore exclude the unconstrained pair before evaluating either phase. On each edge the signed dot is `a cos(t) + b sin(t)` in half-angle radians. Its derivative has at most one zero in the interval, so equal strict endpoint signs exclude an interior maximum of the absolute dot. The dimensionless `1e-10` guards send ambiguous cases through the original angle and alias calculations. Clinical limits and score ties are unchanged. Foreign clamps and singular cases keep their existing paths.

Pending checks cover a changing lower clamp, locked twist, a tied opposite bound, sign-equivalent quaternions, corners and near-edge angles against the general projector. The profile windows predate these changes. Neither the speedup nor completion of the four timed-out scenes has been verified.

### Residual work after fitting the wrist

At `1586b1f889`, [the course](../../packages/motions/src/internal/prepared-tracks/prepare-custody-push/prepareCourse.ts) supplies start, interior carrier keys and end. Release can add another stop. [Grip observation times](../../packages/motions/src/internal/prepared-tracks/prepare-custody-push/pushGripTimes.ts) also include gait or support events, root changes and the original and subdivided midpoints. Those additional observations verify displayed contacts. Only misses away from stops can add passing keys for the one refit. Keep both halves after insertion, following [MoveIt 2 at 5399d2990c18](https://github.com/moveit/moveit2/blob/5399d2990c1836fbb4ec9b77d08b9d6cb10b3a4b/moveit_core/robot_state/src/cartesian_interpolator.cpp#L62-L109). The original observation schedule and the one-refit limit remain in force.

[Key fitting](../../packages/motions/src/internal/prepared-tracks/prepareFitHumanLimbKey.ts) checks a retained hand against its material point after the hinge fit. A miss can enter [point refinement](../../packages/motions/src/internal/prepared-tracks/prepareFitHumanLimbKeyContact.ts) even when the initial projection was shared. The same operation also corrects [a palm resting on the body](../../packages/motions/src/internal/reach-placement/prepareHumanGripBodyGoal.ts) and [a meeting grip](../../packages/motions/src/internal/meeting-contacts/fitHumanMeetingLinkHand.ts). The former can vary the roll, the latter the contact tolerance. A fixed-wrist retry removes the point-only freedom and uses its own admission.

Bind the [digit solver](../../packages/core/src/internal/digit-reach/prepareFitDigitToTarget.ts) at the first required correction. A single slot per hand reader retains only the prepared anatomy, axes, ranges and local socket configuration. Match the copied local coordinates and optional tolerance with `Object.is`, including signed zero and the distinction between absent and explicit tolerance. Remove the reader from the slot during a descent to isolate its scratch on reentry. A changed socket replaces the slot. The original pose, world target, descent, residual, blockage and seed remain separate for every call. Reuse the world anchor from the miss check only when no work callback intervenes. A reporter runs at the original point and may change the request.

The [four obstacle memberships](../../packages/motions/src/internal/arm-clearance/obstacles/readHumanArmObstacleBones.ts) select up to four prepared bone demands. Include elbow and wrist even when the moving arm contributes no obstacle. Admit each updated pose and place every selected collider again. This bounds retained setup independently of track duration. Once clearance and seed recovery succeed, return the wrist already displayed for the clearance check. A rejected correction leaves the original wrist intact.

The [work-count case](../../packages/motions/src/internal/prepared-tracks/prepareFitHumanLimbKeyContact.test.ts) requires seven descents, four socket preparations and two distinct placement demands while the whole body translates, one arm enters and leaves the obstacle set and a caller edits the original point. It compares accepted wrist frames with full pose resolution at zero tolerance, including the signs of zero components. This case ran in the earlier 45-test subset at `84c276b886`. The later leg subset did not exercise the wrist contact path.

For `sled-and-carry` and `workshop`, separate the 120-second gallery paths through pickup and settlement from the later scene path through push. Neither profile counts point refinements. The same profiles also cannot establish that rowing, volleyball or a fixed-wrist refusal reaches this correction. Keep free, locked and continued attempts separate. A changed seed or control branch requires its own solver. In [speed admission](../../packages/motions/src/internal/action-preparation/admitHumanLimbSpeed.ts), each unchanged polynomial segment already binds its derivative for the existing nine probes and bracket refinement. Inserting a pass or changing an adjacent tangent invalidates the dependent coefficients. Keep both sides of a velocity change and every admission and work notification. No temporal subsampling follows from reusing joint geometry.

## What can be solved once

For a single authored arrival at action time 0.5 s, read the target at its prescribed observation time and the shoulder or hip at the arrival. Convert action time to film time once at the frame reader. A free arrival can use the resulting endpoint. Tracking, partner reaction delays, a carried attachment and sustained contact still require their original observations. The midpoint of a clip has no special meaning.

[The effector frame reader](../../packages/motions/src/internal/reach-placement/prepareHumanReachEffectorFrame.ts) resolves a frozen external root, link, segment or site once at its opening. The first result owns the opening diagnostics. A retry could hide an initial refusal or lose a warning. Only a clean result exposes a fixed frame to downstream shortcuts. A successful reading keeps separate copies of the aligned transform and raw axes for oriented tolerances. Self targets depend on the current posture and composite targets can read a second dependency. Both retain their original observation path.

The wrist and ankle readers return fresh point, rotation and contact records so a consumer cannot change a later observation. [The regression cases](../../packages/motions/src/internal/reach-placement/prepareHumanReachEffectorFrame.test.ts) exercise a site that would succeed on retry, require one provider call and check the original film time. They also mutate the first goal and reconstruct each next socket in world space. These checks await batch verification.

[The frame regressions](../../packages/motions/src/internal/reach-placement/prepareHumanReachEffectorFrame.test.ts) cover read-first and observe-first access, mutation of provider and consumer frames, opening diagnostics, a 0.5 s opening at film time 1.5 s and a live partner whose 0.125 s reaction delay stops at contact.

For site position `P`, effector rotation `R` and local socket `c`, the joint target is `P − R c`. [Leg goal preparation](../../packages/motions/src/internal/reach-placement/prepareHumanReachTrajectoryLeg.ts) binds this inverse once when the frame reader proves that the frame is independent of time and posture. A live observation still supplies the current frame. The knee hint, contact freedom and trace remain live. For a point along a lower segment, `P = (1 − s) K + s A`. For positive share `s`, solve to that point with the shortened segment and extend to the ankle. Preserve `A′ = (P′ − (1 − s) K′) / s` in world coordinates, including root motion. The knee itself uses its own law.

[Ozz IKTwoBoneJob at 744eb9d99f60](https://github.com/guillaumeblanc/ozz-animation/blob/744eb9d99f606eda849acb0b1204f7a3dc20bca1/src/animation/runtime/ik_two_bone_job.cc#L59-L295) binds the transforms and segment lengths for a two-bone solve. [Godot at 7c97c297793c](https://github.com/godotengine/godot/blob/7c97c297793ce4711679491d34693a5719a79ebe/scene/3d/two_bone_ik_3d.cpp#L780-L842) places the middle joint on the reach circle with a projected pole. [Tolani, Goswami and Badler](https://www.ambarish.com/paper/Tolani_Goswami_Badler_IK.pdf) describe the remaining swivel freedom and joint limits. Keep the existing [prescribed placement and bounded search](../../packages/core/src/internal/motion-chain/prepareSolveChainFit.ts). A degenerate pole, a projected limit, a blocked branch or a lost wrist turn still needs the original search or refusal. Clamping cannot certify an exact material contact.

### Knee plane for a moving material point

The [unit run at b8aba7fb0b](https://github.com/samchon/automovie/actions/runs/49477447984/job/152312394761) reported displayed point errors of 12.328 mm and 131.902 mm against a 5 mm bound. The latter also removed the anchor for two dependent actions. Another exact target failed the length test before projection. No choice of knee plane extends a fixed hip's reach.

Projecting the resting knee directly onto a horizontal reach selects the lower half of the bend circle. A raised thigh needs the opposite half to let its lower segment hang down. [The material-point solver](../../packages/motions/src/internal/reach-placement/prepareHumanShin.ts) carries the forward direction by the shortest rotation from down to the current hip-to-mark line, as in [folded reach](../../packages/motions/src/internal/reach-placement/prepareFoldHumanReach.ts). It blends the opening hint with this transported direction using the existing swivel channel. A supplied pole keeps its world-space interpolation. Solve the triangle once per key and keep the displayed contact, velocity, range and clearance checks. [The analytic cases](../../packages/motions/src/internal/reach-placement/prepareHumanShin.test.ts) use a level thigh, a vertical lower segment and a lateral chord. The new plane and the affected scenes await integrated verification.

### Level translation before folding a leg

The [leg law](../../packages/motions/src/internal/reach/reachLeg.ts) permits a level shift only when the caller sets `shift: true`. An unconstrained fold used to reject a distant material point during stage preparation, before the pelvis could move. For an effector at fraction `s` along the lower segment, the reaching hip has radius `thigh + s * shank`. The opposite hip retains the whole leg's radius around its planted ankle. Slice each sphere at the current hip height and use the [closest common displacement](../../packages/motions/src/internal/reach-placement/prepare-human-reach-leg-shift/nearestInDiscs.ts). The contact and release keys share the target frame reader. The shifted posture still has to satisfy the full knee solve, support and range checks. A fixed root, an authored fold and a velocity law without permission to shift keep their original constraints.

### Displayed material point and velocity

At local revision `b47f1dda1c`, the seven-file run passed 15 of 20 tests. Both dependent checks at 1.1378814419853276 s reported a 38.657 mm error, down from 131.902 mm and still above the 5 mm limit. Two exact requests failed the length bound at distances 0.7147246 m and 0.7257913 m. A preview missed an event without recording its first refusal in the test output. The new geometry and permitted level-shift regressions passed. This run did not measure real-time playback.

For a displayed knee `K` and ankle `A`, the contact is `(1 - s) K + s A`. Retaining only the fitted ankle mixes that pose with the requested knee when differentiating the curve. [Key fitting](../../packages/motions/src/internal/prepared-tracks/prepareFitHumanLimbKey.ts) reads both joints from a single sparse pose and transforms them to the same key frame. For an automatic pole with a material residual above the existing refinement tolerance, [one projection](../../packages/motions/src/internal/prepared-tracks/prepare-fit-human-limb-key/projectHumanShin.ts) places the measured knee on the original hip-to-mark circle. Reconstruct the ankle, fit once and keep the new seed only when the displayed residual decreases. A prescribed pole, the opening key, a straight limb and an unchanged projection need no second fit. The final site and velocity checks still decide admission.

Use the selected leg's rest offsets for reach and the other leg's offsets for its support disc. The anthropometric average cannot represent an asymmetric rig. This distinction does not establish the cause of either out-of-range request in the symmetric fixture. These follow-up changes await integrated verification.

## Repeated projections

[Projection](../../packages/motions/src/internal/arm-pose-planning/prepareProjectHumanLimb.ts) and [fixed wrist fitting](../../packages/motions/src/internal/hand-kinematics/prepareFitHumanFixedWrist.ts) scope a single source to the alternatives of one request. [The source reader](../../packages/motions/src/internal/limb-chain-placement/prepareSolveHumanLimbFit.ts) shares the reduced pose and mirror image. [The chain reader](../../packages/motions/src/internal/limb-chain-placement/prepareSolveHumanLimbChain.ts) shares authored forward kinematics and the prepared obstacle distance reader. Changing the body, side, pose, placed arms, attachment, rival, bend hint or collision inputs invalidates the source. Root-relative solves stay independent. There is no cross-frame cache.

Every candidate retains its own point, orientation, continuation, elbow ranking and obstruction evaluation. A rejected preferred roll can be skipped at exactly that angle. The unseeded wrist attempt and a seeded zero-offset attempt differ. Keep both. The fixed wrist still measures its displayed position and turn after each candidate. A cold alternative replay requests the chain and obstacle bones instead of resolving every digit.

[Contact fitting](../../packages/motions/src/internal/limb-chain-placement/prepareFitHumanLimbContact.ts) shares the first pass with the ordinary fallback when the transformed continuation offset produces the identical ankle point, including signed zero. A distinct warm start outside its bracket still falls back. Save the latest captured effector frame, materialize the first seed's refinement only on demand and allocate Anderson history only after a residual requires another pass. Keep displayed socket refinement, nearest selection, toe compensation and all original tolerances.

## Sparse poses and exact intermediate checks

Count full swivel searches separately from analytic evaluation. On a free span with an admitted entry, one new arrival can need one search. Two distinct endpoints can need two. [Key fitting](../../packages/motions/src/internal/prepared-tracks/prepareFitHumanLimbKey.ts) already consumes supplied fits. [Playback](../../packages/motions/src/internal/prepared-track-sampling/prepareBendPreparedLimb.ts) reconstructs the hinge from the actual parent frame, endpoint, swivel and twist. These intermediate evaluations do not require a new global search.

### Alternating extrema in [#5198](https://github.com/samchon/automovie/issues/5198)

At `7324fdd3e1`, returning to the opening placed that result in both slots and evicted the opposite endpoint. [Key projection](../../packages/motions/src/internal/prepared-tracks/prepare-fit-human-limb-key/prepareKeyProjection.ts) now holds the opening and the last distinct eligible projection. A hit never writes either slot. A third distinct problem replaces only the second slot. Compare the complete pose, goal and placed sides with the existing structural equality, including signed zero. A continuation, a rival or a goal family bypasses both lookup and insertion. The two entries retain no mutable trial workspace or playback state.

| Input sequence | Calls by inspection before | Required projector calls |
| --- | ---: | ---: |
| A repeated 64 times | 1 | 1 |
| ABABAB | 4 | 2 |
| AB repeated 64 times | 65 | 2 |
| ABBA | 2 | 2 |
| ABCCA | 3 | 3 |
| ABCCAB | 4 | 4 |

The [regression cases](../../packages/motions/src/internal/prepared-tracks/prepareHumanLimbTrackResult.test.ts) count calls below the wrapper. All six key admissions and fit notifications remain visible. Independent single-key fits supply the reference curves for comparing coefficients, timestamps and shuffled joint samples. Changed inputs, diagnostics and refusal indices are checked separately. The hold, repeated alternation, changed-input and signed-zero checks passed at `aa3bd4c174`. [Godot's iterative solver at 7c97c297793c](https://github.com/godotengine/godot/blob/7c97c297793ce4711679491d34693a5719a79ebe/scene/3d/iterate_ik_3d.cpp#L588-L612) illustrates why inner residual iterations have their own stopping rule. Two projections impose no iteration cap.

Keep distinct keys at contact onset and release, a prescribed velocity change, a reversal, a branch change and a change of support or moving reference. Evaluate displayed forward kinematics, joint limits, clearance, contact and rates at all required intermediate observations. Two legal endpoints do not certify a curved path between them. Where a bound cannot certify the span, retain the existing refinement or refusal. A universal two-search cap would erase such guarantees. [Witkin and Kass](https://publications.ri.cmu.edu/spacetime-constraints) formulate animation constraints over time. [Ozz sampling at 744eb9d99f60](https://github.com/guillaumeblanc/ozz-animation/blob/744eb9d99f606eda849acb0b1204f7a3dc20bca1/src/animation/runtime/sampling_job.cc#L427-L464) separates key interpolation from pose preparation. Neither supplies a reach or collision certificate for this rig.

## Curves and coupled constraints

[Curve preparation](../../packages/motions/src/internal/reach/prepareStrikePosition.ts) carries a boundary value to the adjacent span of the same law. Two adjacent degree-five spans need eleven distinct reads of that law. The contact remains a boundary between laws. Store local coefficients for random-access playback and preserve both tangents. [Flash and Hogan](https://newmanlab.mit.edu/wp-content/uploads/2017/09/1985-the-coordination-of-arm-movements-an-experimentally-confirmed-mathematical-model.pdf) motivate minimum jerk for free reaches. [SciPy at e29dcb65a204](https://github.com/scipy/scipy/blob/e29dcb65a2040f04819b426a04b60d44a8f69c04/scipy/interpolate/_cubic.py#L72-L157) shows endpoint derivative constraints in local polynomial form. A rest-to-rest displacement may correct endpoint position while the drive keeps its nonzero velocity.

A future coupled correction would need the material-point Jacobian in a common frame, as in [Drake at a09e1934c7ef](https://github.com/RobotLocomotion/drake/blob/a09e1934c7efe9350ce61edb978375f6c9386862/multibody/plant/multibody_plant.h#L5178). [Pinocchio at b4a22836a550](https://github.com/stack-of-tasks/pinocchio/blob/b4a22836a550cc3f76d9706bcc15d42ee7c9835e/examples/inverse-kinematics.cpp#L39-L72) transforms a pose residual into its local Jacobian and uses damping. [Buss and Kim](https://mathweb.ucsd.edu/~sbuss/ResearchWeb/ikmethods/SdlsPaper.pdf) damp singular directions separately. Both add work and introduce convergence and branch choices. No iterative global solver is added here.

## Reusing a live link reader

[World limb goals](../../packages/motions/src/internal/limb-chain-placement/prepareHumanLimbGoalWorld.ts) bind a bone demand on first use of each attachment. The [same reader](../../packages/motions/src/internal/limb-chain-placement/prepareHumanAttachmentBones.ts) extends a chain's ordinary and paired base demands independently. Replacing the rig or its demand factory invalidates the bindings. Poses, returned points, collider geometry and material rotations remain local to each sample. A supplied set of resolved bones bypasses the attachment reader. The [consumer regression](../../packages/motions/src/internal/limb-chain-placement/prepareHumanLimbGoalWorld.test.ts) alternates chest and head in an observation and a rival reader, requiring four bindings and 128 pose reads across 64 pairs before invalidation. See the [work-count method](work-count-tests.md) and [Ozz's per-job frame inputs](https://github.com/guillaumeblanc/ozz-animation/blob/744eb9d99f606eda849acb0b1204f7a3dc20bca1/src/animation/runtime/ik_two_bone_job.cc#L59-L113).

[Folded reach](../../packages/motions/src/internal/reach-placement/prepareFoldHumanReach.ts) previously captured a new posture function in a newly bound frame for every sample. That rebuilt the selector, posture resolver and bone demand. Bind the live link once and pass the posture only to its timed read. The [regression](../../packages/motions/src/internal/reach-placement/prepareFoldHumanReach.test.ts) requires a single upper-leg demand through 32 alternating reads and observations, including changed root heights at the same second. Every target callback still runs. No timestamp or mutable posture serves as a cache key.

The two endpoints of a material segment both vary at every sample. Evaluate that single interpolation directly. A refused key needs the upper frame and rest length only on the first refusal. Later refusals reuse those rig constants and resolve the current pose again.

## Coupled leg placement

The nine-file check on `aa3bd4c174` admitted 34 of 39 cases. Three requested material points lay outside the two-link reach. Two other cases passed the site check but missed the velocity check by 39.6423 m/s. The latter reads the actual forward kinematics at two keys 2 ms on either side of contact. The polynomial tangent correction vanishes at both endpoints.

The automatic base owns a world-space support pivot. [Level placement](../../packages/motions/src/internal/reach-placement/prepareAutomaticLegBase.ts) intersects the moving hip's reach disc with the disc about the displayed support ankle. The moving radius reserves one neighbouring interval of travel plus spatial refinement. Apply one additive root curve and keep the pivot track. Verify the support position and attitude after resolving the complete base. An explicit lower layer, live inputs or absent permission retain the original base and refusal checks.

For automatic world-space knees only, carry the fitted contact knee relative to its hip onto the adjacent material circles. Continue only neighbours still outside refinement. This follows the legal swivel interval in [the placed-pole solver](../../packages/core/src/internal/hinged-arm-articulation/prepareHingedArmArticulation.ts), preserving the original branch in solver coordinates on both sides. At most two continuation fits run per track. Keep a candidate only if forward kinematics reduces the material residual. Contact, travel and direction checks still decide admission. These changes await the next integrated check.

[The work-count regression](../../packages/motions/src/internal/reach-placement/prepareHumanReachLegShift.test.ts) wraps the actual rig demand. Fixed placement binds no reader. A point within reach needs one binding and one read. An adjusted base needs one binding and two reads, one for each distinct posture. Unrelated head and hand channels must remain unread. At `f137b0cb37` this new case still awaits execution.

### Acquisition and projected support

The 12-file run at `c69f7f998a` passed 50 of 54 cases. The 334.04 s included
80% transformation. This does not measure playback throughput. Inspection of
the actual FK at contact and the adjacent samples separated three causes.

- One authored prop case already received a target 7.98 mm from the named
  point. The displayed material point matched that input to roundoff.
- At acquisition the delayed partner observation switched to the current
  frame, giving a 39.6423 m/s rate error in two cases. Blend that observed
  displacement with the same minimum-jerk weight as the moving hip. Keep
  sampling the live target and preserve the exact contact frame.
- One level translation moved the displayed support ankle by 13.74 mm after
  projection. Only if the plane solution violates the support bounds, use
  [local refinement](../../packages/motions/src/internal/reach-placement/prepare-human-reach-leg-shift/refineHumanLegBase.ts).
  Three root angles and two displacements tangent to the reach sphere keep
  its radius fixed. Scale the relative quaternion vector by the ratio of
  the two refinement resolutions. As in [MuJoCo least squares at da8449a12f4c](https://github.com/google-deepmind/mujoco/blob/da8449a12f4ced1b41fbb8418b863ef437037957/python/mujoco/minimize.py),
  difference the residual and damp the normal equations. Each of two steps
  at most samples five columns and one candidate through a single bound
  pivot reader. Reject a singular solve or lack of improvement. Replay the
  resulting full base and enforce the original foot and reach bounds.

The next 12-file run at `b022f5e551` passed 53 of 55 cases. Both
acquisition rate errors cleared. The projected stance held, but the
redirected material point missed by 12.87 mm. The moving hip reached both
the flexion and twist limits. For a high mark the angle from down to the
mark plus the material triangle's proximal angle bounds the thigh's swing.
Use the excess over the rig's actual flexion limit as the initial pelvis
pitch correction about the placed hip. A successful initial adjustment
costs one additional local FK read and skips the damped solve.

[Exact reach admission](../../packages/motions/src/internal/limb-chain-placement/prepareAdmitHumanLimbReach.ts)
also repeated the attachment binding. Bind the unextended chain and each
distinct attachment only when requested. A toward-only goal binds nothing.
The [admission regression](../../packages/motions/src/internal/limb-chain-placement/prepareAdmitHumanLimbReach.test.ts)
requires three bindings for 66 exact reads while the same goal object
alternates reachable and unreachable positions.

### Integrated limb check

The 13-file Vitest run at `dd63788806` ended at `a15ce00c3f` with 56 of
57 tests passing. No assigned source or test changed during this run.
The redirected placement, acquisition speed and attachment work counts
passed. The remaining assertion at
[the public scene's mark](../../packages/motions/src/striking/AutoMovieMotionHumanStrike.kick.test.ts#L168)
compares the displayed material point with the original site to 5 mm. The
goal supplied to IK already contains a seeded offset of 7.983971698 mm.
The display matches that input to roundoff. Reconcile the target contract at
its owner before claiming scene parity. The 237.66 s run spent 78% in
transformation and 17% in imports. It does not establish a real-time rate.

[CI 49507991480](https://github.com/samchon/automovie/actions/runs/49507991480/job/152415064482)
also reported the named-site miss. The animation's endpoint variation
requested an unbounded two-dimensional draw even though the shin has to
land on a fixed site. Reserve 1 mm of its 5 mm radius for projected FK.
The [existing variation law](../../packages/motions/src/internal/seeded-variation/varyHumanOffset.ts)
scales the truncated distribution before drawing. The seed, dimension and
nonzero variation survive. An authored tangent offset still moves the
nominal site. A rigid transform preserves the length of the remaining
local offset as in [MoveIt 5399d299](https://github.com/moveit/moveit2/blob/5399d2990c1836fbb4ec9b77d08b9d6cb10b3a4b/moveit_core/robot_state/src/attached_body.cpp).
The public regression checks the original site tolerance and the agreement
between the reported variation and the independently displayed point.

### Virtual marks and support projection

The 13-file run at `c61e6f53ac` passed 55 of 57 checks. The marked
endpoint met the site tolerance. A later unmarked extension requested
a folded pose before its virtual mark had been projected into reach.
Read that frame once, preserve its bearing and reserve one fine interval
of travel plus the point tolerance on the actual shin segment. The
minimum-jerk curve uses its normal time budget because the original
virtual mark has no meaningful slack. Authored marks keep their constraints.

On redirection, the second tangent correction crossed a support limit
and increased the residual. Following the bounded descent principle in
MuJoCo `da8449a12f4c` (`python/mujoco/minimize.py`), a worsening step
gets one midpoint read using the existing direction. A flat residual
stops immediately. No extra Jacobian is built and both original residual
tests must pass.

The local 13-file Vitest batch at `c89231de95` passed 58 of 58 checks
in 282.79 s. The shared checkout advanced to `4f434769ce` without
changes to the assigned paths. The batch included the
[curve checks](../../packages/motions/src/internal/reach/prepareStrikePosition.test.ts),
the public marked and virtual cases, redirection, and the
[placement checks](../../packages/motions/src/internal/reach-placement/prepareHumanReachLegShift.test.ts).
The synthetic pivot took six reads for an ordinary correction or flat
refusal, seven for the midpoint recovery. Transformation and imports
accounted for 77% and 18% of the run. Frame time remains unmeasured.

## Verification still due

- Check [mirrored source counts and placement changes](../../packages/motions/src/internal/arm-pose-planning/prepareFitHumanLimb.test.ts), [the ankle bracket](../../packages/motions/src/internal/limb-chain-placement/prepareHumanLimbFit.test.ts), [fixed wrist acceptance](../../packages/motions/src/internal/hand-kinematics/prepareFitHumanFixedWrist.test.ts).
- Compare matched rowing takes and `volleyball:0` with stage attribution. Keep misses visible, including the fixed-wrist cases in five-a-side, wheel-service and fingers. In the earlier artifacts twelve takes retained nineteen fixed-wrist diagnostics. Large turn errors exceed the local one-degree retry window.
- Recheck joint limits, contact, clearance, moving frames and interpolation at the original times and seeds. The earlier runs predate these changes. Runtime improvement and visual parity remain unverified.
