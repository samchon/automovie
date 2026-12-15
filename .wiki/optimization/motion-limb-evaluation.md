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

## What can be solved once

For a single authored arrival at action time 0.5 s, read the target at its prescribed observation time and the shoulder or hip at the arrival. Convert action time to film time once at the frame reader. A free arrival can use the resulting endpoint. Tracking, partner reaction delays, a carried attachment and sustained contact still require their original observations. The midpoint of a clip has no special meaning.

[The effector frame reader](../../packages/motions/src/internal/reach-placement/prepareHumanReachEffectorFrame.ts) resolves a frozen external root, link, segment or site once at its opening. The first result owns the opening diagnostics. A retry could hide an initial refusal or lose a warning. Only a clean result exposes a fixed frame to downstream shortcuts. A successful reading keeps separate copies of the aligned transform and raw axes for oriented tolerances. Self targets depend on the current posture and composite targets can read a second dependency. Both retain their original observation path.

The wrist and ankle readers return fresh point, rotation and contact records so a consumer cannot change a later observation. [The regression cases](../../packages/motions/src/internal/reach-placement/prepareHumanReachEffectorFrame.test.ts) exercise a site that would succeed on retry, require one provider call and check the original film time. They also mutate the first goal and reconstruct each next socket in world space. These checks await batch verification.

[The frame regressions](../../packages/motions/src/internal/reach-placement/prepareHumanReachEffectorFrame.test.ts) cover read-first and observe-first access, mutation of provider and consumer frames, opening diagnostics, a 0.5 s opening at film time 1.5 s and a live partner whose 0.125 s reaction delay stops at contact.

For site position `P`, effector rotation `R` and local socket `c`, the joint target is `P − R c`. [Leg goal preparation](../../packages/motions/src/internal/reach-placement/prepareHumanReachTrajectoryLeg.ts) binds this inverse once when the frame reader proves that the frame is independent of time and posture. A live observation still supplies the current frame. The knee hint, contact freedom and trace remain live. For a point along a lower segment, `P = (1 − s) K + s A`. For positive share `s`, solve to that point with the shortened segment and extend to the ankle. Preserve `A′ = (P′ − (1 − s) K′) / s` in world coordinates, including root motion. The knee itself uses its own law.

[Ozz IKTwoBoneJob at 744eb9d99f60](https://github.com/guillaumeblanc/ozz-animation/blob/744eb9d99f606eda849acb0b1204f7a3dc20bca1/src/animation/runtime/ik_two_bone_job.cc#L59-L295) binds the transforms and segment lengths for a two-bone solve. [Godot at 7c97c297793c](https://github.com/godotengine/godot/blob/7c97c297793ce4711679491d34693a5719a79ebe/scene/3d/two_bone_ik_3d.cpp#L780-L842) places the middle joint on the reach circle with a projected pole. [Tolani, Goswami and Badler](https://www.ambarish.com/paper/Tolani_Goswami_Badler_IK.pdf) describe the remaining swivel freedom and joint limits. Keep the existing [prescribed placement and bounded search](../../packages/core/src/internal/motion-chain/prepareSolveChainFit.ts). A degenerate pole, a projected limit, a blocked branch or a lost wrist turn still needs the original search or refusal. Clamping cannot certify an exact material contact.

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

The [regression cases](../../packages/motions/src/internal/prepared-tracks/prepareHumanLimbTrackResult.test.ts) count calls below the wrapper. All six key admissions and fit notifications remain visible. Independent single-key fits supply the reference curves for comparing coefficients, timestamps and shuffled joint samples. Changed inputs, diagnostics and refusal indices are checked separately. These are acceptance counts, pending execution. [Godot's iterative solver at 7c97c297793c](https://github.com/godotengine/godot/blob/7c97c297793ce4711679491d34693a5719a79ebe/scene/3d/iterate_ik_3d.cpp#L588-L612) illustrates why inner residual iterations have their own stopping rule. Two projections impose no iteration cap.

Keep distinct keys at contact onset and release, a prescribed velocity change, a reversal, a branch change and a change of support or moving reference. Evaluate displayed forward kinematics, joint limits, clearance, contact and rates at all required intermediate observations. Two legal endpoints do not certify a curved path between them. Where a bound cannot certify the span, retain the existing refinement or refusal. A universal two-search cap would erase such guarantees. [Witkin and Kass](https://publications.ri.cmu.edu/spacetime-constraints) formulate animation constraints over time. [Ozz sampling at 744eb9d99f60](https://github.com/guillaumeblanc/ozz-animation/blob/744eb9d99f606eda849acb0b1204f7a3dc20bca1/src/animation/runtime/sampling_job.cc#L427-L464) separates key interpolation from pose preparation. Neither supplies a reach or collision certificate for this rig.

## Curves and coupled constraints

[Curve preparation](../../packages/motions/src/internal/reach/prepareStrikePosition.ts) carries a boundary value to the adjacent span of the same law. Two adjacent degree-five spans need eleven distinct reads of that law. The contact remains a boundary between laws. Store local coefficients for random-access playback and preserve both tangents. [Flash and Hogan](https://newmanlab.mit.edu/wp-content/uploads/2017/09/1985-the-coordination-of-arm-movements-an-experimentally-confirmed-mathematical-model.pdf) motivate minimum jerk for free reaches. [SciPy at e29dcb65a204](https://github.com/scipy/scipy/blob/e29dcb65a2040f04819b426a04b60d44a8f69c04/scipy/interpolate/_cubic.py#L72-L157) shows endpoint derivative constraints in local polynomial form. A rest-to-rest displacement may correct endpoint position while the drive keeps its nonzero velocity.

A future coupled correction would need the material-point Jacobian in a common frame, as in [Drake at a09e1934c7ef](https://github.com/RobotLocomotion/drake/blob/a09e1934c7efe9350ce61edb978375f6c9386862/multibody/plant/multibody_plant.h#L5178). [Pinocchio at b4a22836a550](https://github.com/stack-of-tasks/pinocchio/blob/b4a22836a550cc3f76d9706bcc15d42ee7c9835e/examples/inverse-kinematics.cpp#L39-L72) transforms a pose residual into its local Jacobian and uses damping. [Buss and Kim](https://mathweb.ucsd.edu/~sbuss/ResearchWeb/ikmethods/SdlsPaper.pdf) damp singular directions separately. Both add work and introduce convergence and branch choices. No iterative global solver is added here.

## Verification still due

- Check [mirrored source counts and placement changes](../../packages/motions/src/internal/arm-pose-planning/prepareFitHumanLimb.test.ts), [the ankle bracket](../../packages/motions/src/internal/limb-chain-placement/prepareHumanLimbFit.test.ts), [fixed wrist acceptance](../../packages/motions/src/internal/hand-kinematics/prepareFitHumanFixedWrist.test.ts) and [boundary counts, random access and two-sided speed](../../packages/motions/src/internal/reach/prepareStrikePosition.test.ts).
- Compare matched rowing takes and `volleyball:0` with stage attribution. Keep misses visible, including the fixed-wrist cases in five-a-side, wheel-service and fingers. In the earlier artifacts twelve takes retained nineteen fixed-wrist diagnostics. Large turn errors exceed the local one-degree retry window.
- Recheck joint limits, contact, clearance, moving frames and interpolation at the original times and seeds. The earlier runs predate these changes. Runtime improvement and visual parity remain unverified.
