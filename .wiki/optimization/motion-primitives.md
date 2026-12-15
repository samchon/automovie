# Shared motion primitives in PR #5159

## Partial goal tracks

Pass the selected effectors, attachment frames and digit bones into posture resolution. Use the fitted seed entries, including null entries, to refit the same plants after projection. A refusal returns only a prefix, so retry every plant in that case. A prescribed world hand can skip an independent opposite arm. Keep joint collision searches, attachments and earlier fits that can refuse before the hand. In [ozz-animation at 744eb9d](https://github.com/guillaumeblanc/ozz-animation/blob/744eb9d/samples/foot_ik/sample_foot_ik.cc), the foot IK sample bounds the local-to-model update between hip and ankle before updating descendants. Here the dependency set includes the goal carrier as well. The regression compares the selected track with an isolated hand and counts opposite target reads. Runtime parity and cost remain unverified.

The planted refit runs after the digit fit. A hand riding a planted foot can therefore depend on the index finger carrying the foot. Collect every planted carrier across keyed postures with digit goals before selecting digits. This keeps the parent frames used in [ozz-animation LocalToModelJob at 744eb9d](https://github.com/guillaumeblanc/ozz-animation/blob/744eb9d/src/animation/runtime/local_to_model_job.cc#L95-L98) and the extra attachment frames needed here. The union can include a carrier used at only one key. The regression counts target reads for both the required index and an independent middle finger.

The carrier regression also resolves every digit and explicitly refits both plants after projection. It checks that this changes the hand frame relative to the foot and compares the selected track at both keys against that final frame. Counting digit reads alone missed an omitted refit. The comparison awaits batch execution.

## Preparation profile

Start with preparation. It accounted for 92.8% of the three timed stages across 865 completed cases in the [motion profile](https://github.com/samchon/automovie/actions/runs/49431912258/artifacts/16828994555). The PR head was `70e51b568f`. The artifact records merge revision `e4559efd5d`.

| Outcome | Cases | Preparation | Sampling | Packing |
| --- | ---: | ---: | ---: | ---: |
| Completed within budget or slow | 846 + 19 | 1,839.51 s | 137.91 s | 4.46 s |
| Refused during preparation | 225 | 2,607.00 s | Unreached | Unreached |
| Timed out during preparation | 3 | 120 s limit each | Unreached | Unreached |

These are sums across cases. The timeouts cut off `snapshot:1`, `snapshot:3` and `workshop:2`. Keep them separate when comparing completed work. The [unit results](https://github.com/samchon/automovie/actions/runs/49431912189/artifacts/16830234362) include 27 cases taking at least 10 s each. Seven reach cases account for 128.17 s of cumulative test time. Parallel tests can overlap in wall time.

## Trace a pickup from intent to playback

The 38 completed scenes containing `pickUp` spent 456.82 s preparing and 15.56 s sampling. In 136 refused cases the diagnostic mentioned an arm crossing the body during pickup. Only 115 of those first refused at `pickUp`. Check the producing action before attributing a dependent failure. The profile times whole cases and cannot isolate the cost of a grip, an inverse kinematics solve or a collision check.

1. Declare the approach, grasp and lift in the action law. Fix the contact time, target frame and affected channels. Place keys at events and branch points, such as a change of support. Pass the same contact frame and time to both participants.
2. Fit the keys in the shared command. For a fixed shoulder, limb lengths, wrist socket and elbow pole, use analytic two-link inverse kinematics. Check joint limits, contact and clearance before constructing the full path. Reserve numerical fitting for the remaining coupled constraints. [ozz-animation at `744eb9d99f60`](https://github.com/guillaumeblanc/ozz-animation/blob/744eb9d99f606eda849acb0b1204f7a3dc20bca1/src/animation/runtime/ik_two_bone_job.cc#L336-L376) illustrates how to skip even the geometry setup when no correction is requested.
3. Prepare the [curve](motion-curve-evaluation.md) from admitted values and rates. Use a minimum-jerk quintic between stops. For a cubic, preserve the outgoing and incoming rates at the two ends, as in [SciPy at `e29dcb65a204`](https://github.com/scipy/scipy/blob/e29dcb65a2040f04819b426a04b60d44a8f69c04/scipy/interpolate/_cubic.py#L146-L153). A moving grasp can have nonzero velocity. Keep the object offset in the hand frame during the lift.
4. Check the sweep between keys. Clear endpoints can hide a forearm crossing the torso. Refine the affected interval when the motion bound cannot certify clearance. After a [pickup repair](pickup-repair.md), check the displayed motion with the opposite arm, fingers and supports present.
5. At time `t`, select the active interval and evaluate only the requested channels and their dependencies. [Ruckig at `14c9814ff00e`](https://github.com/pantor/ruckig/blob/14c9814ff00e683daa3877028b422411d2264653/include/ruckig/trajectory.hpp#L73-L136) locates the section and uses local time. A goal moving relative to the shoulder still needs its current frame. Read the prepared swivel and twist to place the arm.

## Reuse only what stays fixed

| Consumer | Work to avoid | What invalidates reuse |
| --- | --- | --- |
| [Grip planner](../../packages/motions/src/internal/grip/planGrip.ts) | Repeating an unchanged approach for a different grip candidate | A changed target, wrist constraint, seed, time, upper body or predecessor pose. Recompute neighboring segments when their tangents depend on a changed key. |
| [Arm transport and holds](motion-key-planning.md) | Measuring 49 poses per arm for a joint path when an analytic bridge succeeds with a known speed bound. Preparing a numerical solver before checking a continued pose. | A detour changes the arc. A moving anchor changes the fit. The optimizer also needs nearby collision pairs outside the admission query. |
| [Pose tracks](../../packages/motions/src/internal/pose/poseKeysResult.ts) and [finger tracks](../../packages/motions/src/internal/grip/digitTracks.ts) | Reconstructing admitted coordinates for each joint or preparing the same grip weight for each finger | A changed coordinate frame or weight curve. Preserve range checks on all authored coordinates even when playback selects fewer channels. |

Keep reuse local to one preparation. [MuJoCo at `da8449a12f4c`](https://github.com/google-deepmind/mujoco/blob/da8449a12f4ced1b41fbb8418b863ef437037957/src/engine/engine_forward.c#L2628-L2652) separates position and velocity work so a caller can skip an unchanged stage. Before sharing an approach across grip candidates, establish which later keys can alter that approach. The profile contains no candidate or reuse counts.

[Free flight under constant gravity](../../packages/core/src/internal/motion-ballistic/prepareFree.ts) and the [linear damped oscillator](../../packages/core/src/internal/secondary-motion/damped-oscillator/prepareDampedOscillator.ts) already have closed forms. If a required response depends on previous states and has no adequate kinematic or analytic solution, integrate only the affected coordinates over its active interval during preparation. Store a trajectory that supports seeking without replaying earlier frames.

## Compare the next run

Match case ID, composition digest, frame rate and frame count. Compare preparation, sampling and packing separately for cases completed in both runs. Report budget transitions, recovered cases, new refusals and timeouts separately. Changes to composition or runner limit timing comparisons.

Check event poses, one-sided rates, contact drift, joint limits, sweep clearance and first refusal diagnostics. Read the same times in forward, reverse and shuffled order. Use targeted regression cases to count curve preparations, arm placements and optimizer calls on unchanged and changed inputs. Both baseline workflows failed. The local changes have no measured speedup yet.
