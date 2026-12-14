# Vehicle entry and seated ride repair

## Observations

The investigation at `5b8e72f607` follows the [unit job](https://github.com/samchon/automovie/actions/runs/49385631704/job/151995796554) on `0d8b3aeaf3`. Five vehicle assertions failed. The male driver missed the seat by 100 mm at the last bearing key in two plans. Two low-opening cases failed to report the expected reach refusal. An earlier placement failure can prevent aperture admission from running. The female driver's fixed right upper arm overlapped the spine by 2.6 mm.

The [gallery job](https://github.com/samchon/automovie/actions/runs/49385631640/job/151995795924) also found 6.3 to 6.9 mm of forearm overlap as the car ride began. Three motorcycle variants reported 106.8 mm of right thigh penetration into the hand at 2.332 s. The other-bodies case reported 26.4 mm of pelvis penetration into the forearm at 1.662 s. The motorcycle bake exceeded 120 s. These failures require independent replay, including the other-bodies case whose reported pair differs.

The [profile artifact](https://github.com/samchon/automovie/actions/runs/49385631634/artifacts/16807287293) used `f0935707cc`. The nine slow scenes involving seated rides exceeded their budgets by a combined 114.02 s. This is scene time. The contribution of rider preparation remains unmeasured.

## Design

* Car entry uses different headings for first sitting and final alignment. Applying the final steering angles to both support preferences coupled swivel choice to seat placement. Keep the anatomical grip datum and let support placement determine both roots. After doorway flexion, inspect the displayed arm with the same overlap test used at the start of the ride. If obstructed, solve at the displayed wrist position and orientation with an outward elbow pole. Continue the swivel from the first grip using the support solver's short arc. Refuse an obstructed final result. This adds one endpoint inspection and limits the second fit to an obstructed arm.
* On an astride mount the authored shoulder opens while the far thigh crosses. A single hand transport to the lap lost that intermediate pose. Prepare the open wrist and pole on the displayed crossing key with the swing clearance reader. Carry the outgoing arm into the landing transport. Keep the thigh landing region and include the crossing and landing on the arm sampling grid. Splitting the span adds preparation work on keyed mounts.
* Both grips and the saddle share one articulation observation at each admission sample. Trunk lean consumes the hand progress already sampled. A settled ride can share one posture and carrier frame after the grip take only when the support certifies the whole remaining interval and there is no acquisition, posting, equestrian articulation or playback. Working-seat selection still judges the pair and both soles. Moving rides retain independent reads in any order. No mutable last-time cache crosses observations.

## Sources and verification

* MuJoCo `da8449a12f4ced1b41fbb8418b863ef437037957`, `src/engine/engine_forward.c`, `mj_fwdPosition` and `mj_forwardSkip`. Reuse position-dependent work only while its inputs remain fixed.
* ozz-animation `744eb9d99f606eda849acb0b1204f7a3dc20bca1`, `src/animation/runtime/ik_two_bone_job.cc`. The pole vector guides the intermediate joint independently of the effector. AutoMovie retains its own contact, swivel and overlap solvers.

Both sources were read under `D:/github/contributions`. The new regression requests the ride in reverse and repeated order on certified and moving supports. Batch verification still owes all five unit cases, the stationary-tail regression, car and motorcycle scenes across bodies and seeds, hand speed and aperture checks, working-seat contact parity and the full profile comparison. No performance gain or collision clearance has been measured for this revision.
