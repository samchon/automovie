# Motion scheduling, settlement and support

## What the profile can explain

[Motion profile 49462658798](https://github.com/samchon/automovie/actions/runs/49462658798/job/152267694343) ran head `bb709b98b4` on merge `a45534a95092fddbaf91f8c0df04285749b49da6`. Artifact `16843656884` contains all shards. [Run 49460209083](https://github.com/samchon/automovie/actions/runs/49460209083) at `83e98ebbdf` lacked shard 8, so compare matching take IDs and inputs only.

| Scene | Take | Preparation or refusal | What to investigate |
| --- | --- | --- | --- |
| park-a-cart | 0, 1, 2, 3 | 1.595, 3.158, 0.344, 3.981 seconds of preparation | Takes 1 and 3 exceeded their 2.449 and 2.662 seconds of film. Keep all four starts to check variation. |
| snapshot | 0, 1, 2, 3 | Refused after 82.404, 94.017, 58.620, 107.376 seconds elapsed | The first reported errors were photograph target misses. The refused rows carry no completed preparation duration. |

Missing anchors appeared in 52 rows, seven as the first diagnostic. A rejected action cannot publish a cue. Keep the initial failure and its dependent diagnostics together when comparing runs. The artifact omits the causal link, so a missing anchor alone cannot establish a scheduling defect. The [snapshot investigation](snapshot-preparation.md) and [source survey](motion-source-survey.md) cover motion planning costs outside this scheduler.

## Resolve each declared dependency in order

[AutoMovieCoreSchedule](../../packages/core/src/composition/AutoMovieCoreSchedule.ts) collects subjects, declared anchors and potential references during placement compilation. A parameter string can name an anchor, even when nested inside arrays or objects. Include alignment anchors and event cuts. Collect references separately for each interruptible sequence link. An ordinary sequence outside a parallel group needs no reference scan.

Each resolution owns a subject index and an anchor index. Register a group before placing its first child. Insertion order across nested groups determines which pending part answers a demand. A horizon checks pending parts before placing parts, even if the placing part entered first. Read its current prefix time. An interrupted sequence returns to pending in its original slot. Remove only completed parts. For meetings, count distinct sibling parts per subject for the entire group, including siblings already placed. A repeated subject inside one part still contributes one.

This moves a lookup from all waiting parts to the matching bucket. A common subject in every part still costs a linear scan, and short groups pay for index allocation. A global sorted queue would lose prefix and cycle behavior. A permanent cursor would skip a part that resumed after an anchor block. Recompile on every resolution to pick up edits. Preserve the order of timing callbacks, state publication, random draws and the first refusal.

[Blender's dependency evaluator at 93044e114a5b](https://github.com/blender/blender/blob/93044e114a5ba9a8faa154882ad3f6b4e4d2d95c/source/blender/depsgraph/intern/eval/deg_eval.cc#L142-L305) separates graph membership from outstanding work. [Acar, Blelloch and Harper](https://www.cs.cmu.edu/~rwh/papers/afp/toplas06.pdf) describe change propagation through dynamic dependencies. Here membership is known at compilation and callback demands determine traversal. Scheduling remains synchronous.

## Recheck prop writers on the film clock

For a point contact at local time `u`, read the target at `offset + u` using the placement's current clock. A moving handle can turn between two reads, so retain the live frame reader. Continuous grips still require checks over the full contact interval. The scheduler can share the identity of a dependency without sharing a sampled pose.

[Placement](../../packages/motions/src/internal/action-placement/preparePropSettleBaseline.ts) and [settlement](../../packages/motions/src/internal/action-placement/isPropStaticForSettle.ts) each make one fresh [writer sweep](../../packages/motions/src/internal/action-placement/visitPropInteractions.ts) across segments and overlays for all eligible movable props. The context consolidates reads per subject. One subject uses direct comparison. Multiple subjects use a local lookup map. For each segment, record the first visible grip per subject once, even when both hands hold it. The matched sequence for each prop retains performer and segment order. A grip is visible to a frame strictly after closing and to a custody query at closing. A prop track becomes visible at the later of entry and track start.

Retain carrier prefix checks, including motion and transition identities, timing, prior holds, cuts and layers. A new opaque writer invalidates reuse even if it mutates the same motion object. Attempted actions, dynamic queries and unsettled dependencies retain their existing preparation paths. A sweep avoids rescanning unrelated tracks for each prop but still visits every segment. No segment result survives across sweeps.

[MoveIt 2 at 5399d2990c18](https://github.com/moveit/moveit2/blob/5399d2990c1836fbb4ec9b77d08b9d6cb10b3a4b/moveit_core/robot_state/src/robot_state.cpp) updates dirty transforms. [ozz-animation at 744eb9d99f60](https://github.com/guillaumeblanc/ozz-animation/blob/744eb9d99f606eda849acb0b1204f7a3dc20bca1/src/animation/runtime/sampling_job.cc#L177-L294) tracks changing sample intervals. AutoMovie exposes mutable writers without a universal revision counter. Fresh sweeps keep that invalidation boundary explicit.

## Rank support seeds without dropping constraints

[Support key selection](../../packages/motions/src/internal/support-contacts/prepareSupportKeySolved.ts) reuses the original repeated posture's evaluation within the same solve, keeping a shifted alternative separate. [Support merit](../../packages/motions/src/internal/support-contacts/prepareFastSupportMerit.ts) computes floor heights and ownership for both residuals and ranking. Full evaluation additionally materializes witness positions, collider minima and bearing minima. Only the full evaluation supplies the admission data.

For packed hulls, rank seeds and form residuals using just the Y row of the composed rotation. Compute the other six coefficients once per hull only when recording full witnesses. Preserve vertex order and the first lowest vertex on ties. The regression compares the residual count and each component at zero tolerance, including the sign of zero.

Earlier keys compete by strict improvement. Sum floor terms, pair gaps and target errors in the existing order. With nonnegative weights each partial sum is a lower bound. Compare `partial * MM >= incumbent` before the next expensive term, preserving the full score's rounding and the first winner on ties. A negative weight disables pruning. Pull cost does not affect this ranking. Keep the same seed order, body projection, full admission checks and fallback solver.

[Gottschalk, Lin and Manocha](https://web.stanford.edu/class/cs273/refs/obb.pdf) motivate conservative rejection before detailed geometry work. The bound here comes from the additive score. [Kovar, Schreiner and Gleicher](https://research.cs.wisc.edu/graphics/Papers/Gleicher/Mocap/cleanup.pdf) describe why foot constraints must survive motion editing. No contact tolerance changes.

## Verification scope

- [Schedule tests](../../packages/core/src/composition/AutoMovieCoreSchedule.test.ts) check one parameter scan per occurrence, re-resolution after a parameter change, interrupted prefixes, cycle reads, sibling meetings, declaration order and anchor demand.
- [Settlement tests](../../packages/motions/src/internal/action-placement/preparePropSettleBaseline.test.ts) count track reads across two props, distinguish frame and custody boundaries, detect removed grips and reject opaque writes on the same motion.
- [Support tests](../../packages/motions/src/internal/support-contacts/prepareFastSupportMerit.test.ts) count skipped goal reads and compare tie, winning and signed-weight scores against full evaluation. [Key tests](../../packages/motions/src/internal/support-contacts/prepareSupportKeySolved.test.ts) exercise admission.
- The implementation batch has no post-change runtime result yet. Compare the same take IDs, seeds and input digests in the next complete profile, including rejected takes. Check the existing support, transition, cart and assisted-walk regressions as well as the targeted cases. Elapsed refusal time, successful preparation time and playback time are separate quantities. The baseline alone gives no function-level speedup.
