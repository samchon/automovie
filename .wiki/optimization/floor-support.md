# Floor support preparation

## Compare the same inputs

These 24 fps trials start with a stand. Each row retains its composition digest and frame count across the two CI runs. The revision in the artifact is the pull request's test merge.

| Trial | Digest | Frames | [13dffcd75d, run 49342522051](https://github.com/samchon/automovie/actions/runs/49342522051) | [83fbbb1132, run 49350451597](https://github.com/samchon/automovie/actions/runs/49350451597) |
| --- | --- | ---: | ---: | ---: |
| pushUp | `cecae85a48aed5b2` | 253 | 140.69 ms | 158.45 ms |
| plank | `1072de3fdd5fc6d3` | 229 | 130.32 ms | 182.47 ms |
| sidePlank | `0977ad6ad81eb92d` | 241 | 250.00 ms | 91.30 ms |

Read `timing.preparationMs` from shards 4, 6 and 5 respectively. Only the last side plank finished below 100 ms. These single observations include the transition from standing. They cannot attribute time to a particular function.

## Carry the floor query into forward kinematics

`prepareSupportInterval` selects the segment indices for a stationary span from its two endpoints. The pin reader still requested every collider frame and assembled every canonical joint for each adaptive probe. The hip clearance check also assembled the whole skeleton to inspect two hips. Restrict each direct assembly to the ancestors of the observed bones. Include the pin even when its segment is high. Preserve the original segment order, the projection with root height zero and the full collider set for moving material and empty selections.

In `D:/github/contributions/ozz-animation` at `744eb9d99f`, `src/animation/runtime/local_to_model_job.cc` limits `LocalToModelJob::Run` to a contiguous hierarchy range. In `D:/github/contributions/mujoco` at `da8449a12f`, `src/engine/engine_core_util.c` follows joint ancestors in `mj_jac`. A hand pin and two feet can span separate branches. Use the union of their ancestor chains in skeleton order through `prepareDirectPostureBones`. Digit goals can introduce extra dependencies, so retain full digit fitting for those postures.

Reuse only the prepared reader for an identical bone set during plan construction. Read the current posture on every probe. Compare the next CI trials against both rows of history and check both side planks, repeated push-ups, pin drift and reversed reads. The cost reduction and pose parity remain unverified.
