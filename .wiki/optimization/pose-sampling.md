# Fixed-point animation keys

[Unit job 151869985921](https://github.com/samchon/automovie/actions/runs/49350451626/job/151869985921) at `546d5aa0c1` reported a maximum hand height of 0.838155 m against an initial shoulder height of 1.401476 m. The new regression in `cc674d90c6` sampled 41 instants. That log does not identify which internal constraint failed.

## Placement and playback

`HumanSwordFollow` assigns zero displacement to a fixed point. `HumanSwordCutAt` previously required an absent target to use the joint key sequence. A fixed point therefore requested a continuous world-space fit between the authored keys. In `composeMotionHumanAction`, a failed provisional arm solve leaves only the admitted writers. `readHumanActionPlan` can expose that prefix during placement. Final preparation calls the plan's deferred admission and can report the refusal.

For a complete single-arm gesture with a fixed point, use the same body clearance and joint transport as a free gesture. Preserve the explicit point and its reach check. A moving frame, a supported gesture or a partial motion still needs its original path. Each joint transport starts from its predecessor's outgoing pose.

## Reference and verification

The local checkout `D:/github/contributions/ozz-animation` at `744eb9d99f606eda849acb0b1204f7a3dc20bca1` separates [sampling local transforms](https://github.com/guillaumeblanc/ozz-animation/blob/744eb9d99f606eda849acb0b1204f7a3dc20bca1/src/animation/runtime/sampling_job.cc#L449-L451) from [composing the parent and local matrices](https://github.com/guillaumeblanc/ozz-animation/blob/744eb9d99f606eda849acb0b1204f7a3dc20bca1/src/animation/runtime/local_to_model_job.cc#L95-L98). AutoMovie keeps its own constrained interpolator and evaluates the resulting world-space joints for the height check.

The pending batch must verify both placement and final preparation. The regression retains the 41 samples and 0.1 m margin, then seeks back to the first authored arm key and checks that key directly. Corrected playback and preparation cost remain unverified.
