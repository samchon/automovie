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

## Settle a partner once per dependency

The [website job 152263416997](https://github.com/samchon/automovie/actions/runs/49462658983/job/152263416997) sampled the last 20 seconds of `stage-slap` on “Another seed” before timeout. Of 13,779 samples, 82.8% included [settlement](../../packages/motions/src/internal/limb-swivel/settleHumanSegments.ts) on the stack. This includes work inside templates and their trajectory solvers. The largest individual entries included garbage collection at 17.2%, KKT factor solves at 6.6% and link sweeps at 4.1%. These figures overlap with ancestor totals. They cannot predict a speedup from removing scheduler work.

An action depends on all its predecessors. For each performer retain the highest action index whose preparation has begun. Reserve the entire requested prefix before invoking the first writer. Process only newly reserved indices in ascending order. During a cycle, a nested read of an action already on this chain still sees its placed version. An independent demand beyond the chain can extend the prefix. Keep the original film order and walk-order tie break across performers.

On an ordered track, a displayed time strictly before the next unreserved entry needs no additional lookup. At the entry itself, consult the entered-action selector so simultaneous starts keep their precedence. An out-of-order entry disables the time shortcut. This is the single-schedule counterpart of the [Blender dependency evaluator's scheduled flag](https://github.com/blender/blender/blob/93044e114a5ba9a8faa154882ad3f6b4e4d2d95c/source/blender/depsgraph/intern/eval/deg_eval.cc#L282-L305). The prefix is local to settlement. Every frame still reads the live composition and its requested channels, and an action that depends on another person's movement still prepares against the completed film.

[Display selection](../../packages/motions/src/internal/frame-composition/prepareReadHumanDisplay.ts) still runs once for each frame. Pass that selection directly to settlement only when both use the same bound selector and the representative time remains inside the selected action. A changed selector, an unbound placement, another interval or a custom readiness callback retains the ordinary time lookup. This saves a second selection at a new dependency boundary and leaves the pose solver intact.

Skip prop placement only when neither the previous nor current tracks own a prop. A removed writer must still clear its old span. With no prop changes or goal tracks, the limb fitting pass would return the same motion. Copy tracks only on the first successful writer installation. Keep all contact callbacks, notices, failure previews and carry admission checks. Build recovery readers only for the requested arm when continuation fails. Share reader setup within one anchor pass and keep each branch's posture samples separate.

[Settlement regressions](../../packages/motions/src/internal/limb-swivel/settleHumanSegments.test.ts) exercise repeated and reverse time requests, a nested read at the next entry, an out-of-order third action, and a writer that supplies a placement only on the second settlement pass. Check all four stage-slap variants in the next complete profile and compare the same seed and film clock. A trajectory timeout may persist after the scheduling work disappears.

## Separate frame selection from solving and dispatch

All four `stage-slap` rows in [profile 49462658798](https://github.com/samchon/automovie/actions/runs/49462658798/job/152267694343) reached the 120-second deadline without a completed preparation duration. The [website run](https://github.com/samchon/automovie/actions/runs/49462658983/job/152263416997) reports computing timeouts for those variants. Its queued `scuffle` and `sword-drill` variants exhausted their bake budget before dispatch. Exclude those waits from motion costs. The website samples at 12 fps and the motion profile at 24 fps. Neither baseline isolates the time spent choosing an action.

The [frame reader](../../packages/motions/src/internal/frame-composition/prepareReadHumanFrame.ts) asks the display clock to choose an action, reads its composition with the requested channels, applies quiet movement at the original requested time and builds a pose. The clock ordinarily calls the bound selector once per frame. A representative time in another action requires another selection. During placement, the readiness callback may install a selector, so the clock reads the selection again after the callback.

The [settled selector](../../packages/motions/src/internal/action-placement/prepareFindSettledHumanSegment.ts) records one start per placement during its reverse sweep. A later placement suppresses earlier placements with equal or later starts. Keep the last interval index local to the reader and check both ends before reuse. On a miss, search for the first start strictly after the request. This adapts [ozz-animation's bidirectional sampling cursor](https://github.com/guillaumeblanc/ozz-animation/blob/744eb9d99f606eda849acb0b1204f7a3dc20bca1/src/animation/runtime/sampling_job.cc#L188-L294) to a fixed clock with random seeks. The retained starts cost one number per surviving action. No frame, callback result or requested time is memoized.

Only a [registered readiness callback](../../packages/motions/src/internal/frame-composition/HUMAN_SETTLEMENT_READERS.ts) for that person and selector can consume the known index. The weak key expires with the callback. A custom function with matching property names still receives each shown time with the original receiver. [Selector tests](../../packages/motions/src/internal/action-placement/prepareFindSettledHumanSegment.test.ts) count placement reads across repeated, reverse and boundary requests. The frame regression checks the sign of zero and repeated callbacks. These cases and the integrated profile remain unverified.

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
