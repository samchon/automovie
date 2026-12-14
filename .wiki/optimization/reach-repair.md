# Reach keys and arm clearance

The [website check](https://github.com/samchon/automovie/actions/runs/49385631640/job/151995795924) on `0d8b3aeaf3` reported an unverified hinge in `lifts-and-carries` and fixed wrists with position errors rounded to zero and rotations outside the joint limit in `fingers`. The [unit run](https://github.com/samchon/automovie/actions/runs/49385631704/job/151995796554) also found a displayed hand miss during assisted walking. Check these separately from the [preparation budget](https://github.com/samchon/automovie/actions/runs/49385631634/job/152002103575). The profile records whole takes and cannot attribute their cost to a solver.

## Which wrist should replay?

[Reach preparation](../../packages/motions/src/internal/reach/reachPrepareArm.ts) used to drop an explicit lower layer for a stationary world target. A moving shoulder changes reach even when the target stays put. Supply the layer once, including when the context already carries it. Recourse, the crouch fit and the final key use the outgoing base sample and keep the other driven arm clear. Fixed touches use the key solver and check both the displayed wrist position and attitude.

[Socket refinement](../../packages/motions/src/internal/limb-chain-placement/prepareFitHumanLimbContact.ts) can keep an earlier fit when the next correction increases the error. Replay a cold alternative at the retained wrist target. A free hand can pivot around its contact, so check its selected rotation and the original material point. Keep the authored rotation for constrained turns. A missing seed, changed branch, clamp, obstruction or missed endpoint still rejects replay. The distinction between a correction and a reached target follows [ozz-animation `IKTwoBoneJob::Run`](https://github.com/guillaumeblanc/ozz-animation/blob/744eb9d99f606eda849acb0b1204f7a3dc20bca1/src/animation/runtime/ik_two_bone_job.cc#L336-L363).

Free meeting links can request the same point correction as a resting palm. A strict opening bearing cannot request it. The link owner still checks the displayed hand in the moving partner frame.

## Clearance cost

[Arc generation](../../packages/motions/src/internal/arm-trajectory/clearance/buildHumanArmClearanceArcSeeds.ts) binds the obstructed spans once and generates one offset across all spans at a time. A successful reversed approach skips arc preparation. An early success skips the remaining offsets. Exhaustion still ranks the complete set and retains the same fallback and full-grid checks.

The local optimizer shares the ranking evaluator and can reuse the initial reading only when range projection leaves every coordinate identical. This follows the unchanged-point condition in [Ceres `EvaluationCallback`](https://github.com/ceres-solver/ceres-solver/blob/70d6efc7c7562865e8939afae5ef15846369b6b1/include/ceres/evaluation_callback.h#L74-L79). Still solves and interpolated knot grids retain their own readers. The all-fail path still pays for every candidate and adds a coordinate comparison before polishing.

The next combined run must check displayed contact, clearance, joint limits and duration against the original cases and seeds. Neither the number of recovered takes nor the change in preparation time has been measured.
