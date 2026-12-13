# Law design

An action law takes a body, parameters, skill, entry state and targets.

## What a law holds

A law holds only data: key poses, contacts, timing, transitions and its vocabulary. It composes the public motion commands and kernels through the grammar's operators, and builds its clock, base and parts from the public authoring owners.

A law implements no logic or algorithm of its own, such as a solver, search, bisection, scan, per-frame fit or tolerance. It calls no planner directly. When no public command expresses the act, the capability is missing from the package that owns the commands, and the law waits for it.

## Pose by time

Divide every function that computes motion from a live input as `prepare(a) → prepare(b) → timeFn(t)`. A live input is the time or a value that varies with it, such as a segment's [`u`](time.md#reading-a-curve), a moving support or a tracked partner. Every other input is fixed, and so is an element of fixed data that the time selects. Each field of an object is its own input.

Motion includes its events, contacts, holds and intermediate values, such as a blend weight. Divide a helper and a function that prepares nothing the same way. Arithmetic with no fixed input, such as a vector's scale, is not divided.

Give every time its [standard form](time.md#forms).

Give each moment at which fixed inputs become known one stage. Give the last stage every live input and no other. Before returning the next stage, a stage computes every value fixed by then that a later stage needs. Each preparing stage runs once per set of inputs.

Identify the requested channels and the inputs each one needs. For each contact, resolve the target frame and arrival time once and share them across the participants. A template declares the intended contact, timing and any required approach, bend or velocity. A tracked target stays live for as long as the contact follows it.

A shared command resolves the remaining degrees of freedom. Use geometry when it determines a feasible pose. A fixed shoulder, arm lengths, wrist target and elbow direction determine a two-link reach. Check the joint limits and clearance before accepting it. Restrict numerical fitting to the constraints that still interact.

Prepare the event poses, intermediate keys and curve coefficients. Evaluate only the requested channels at `t`, without replaying earlier frames or preparing either participant again. Where a response depends on previous states, integrate only its active interval during preparation and expose a reader that can seek to any second.

The law places keys only at its [events](#events-and-the-decisive-instant) and branch points. It passes each shared command its keys, goals and affected channels, and prepares only the optional parts it uses. The command owns every solve, fit, search and blend within the authored window. [Unreal Motion Warping](https://dev.epicgames.com/documentation/unreal-engine/motion-warping-in-unreal-engine) and [Godot AnimationTree](https://docs.godotengine.org/en/stable/tutorials/animation/animation_tree.html) divide the work the same way.

Prepare each dependent phase, cut and layer from its predecessor's displayed state.

A value passes from the call that computes it only as an argument, a return value or a constant the returned stage captures. Within a single preparation call, a stage may deduplicate identical immutable inputs deterministically by value and discard that table when preparation returns. Sampling (`timeFn(t)`) keeps no hidden result cache, never skips computation by remembering prior outputs and keeps no logical state outside its prepared result, so repeated, shuffled and reverse-order reads at one second return one pose. A stage may reuse a preallocated scratch workspace (such as a `Float64Array` or pose-frame buffer, as in ozz-animation `SamplingJob::Context`, Pinocchio `Data` and Clarabel) only when every entry is overwritten before it is read, a re-entrancy borrow guard protects nested calls and no reference to the scratch buffer escapes to callers.

A table or cache is prepared data. The stage that owns its inputs fills it once, the returned stage captures it, and `timeFn(t)` reads it by index or closed form. ozz-animation samples its read-only `Animation` keys this way (`sampling_job.cc`).

A channel's live inputs form no cycle. A performer reads another performer only through evaluation steps that precede its own. A goal never reads its target through the effector that holds it.

Measure preparation on one core against the caller's latency target. Use the take's duration as an additional bound on total work.

Measure samples separately. The samples of hundreds of performers acting at once, such as a formation in battle, fit in one frame, as in real-time games and 3D films. They leave most of that frame's time for rendering.

## Entry state

Start from the displayed pose and velocity, planted feet and held objects. Take the first keys of the root, supports and effectors from that state. A joint offset the law cannot key from it decays through its [declared cut](transitions.md#declared-cuts).

## Events and the decisive instant

Name the phase boundaries, contact starts and ends, and the decisive instant if any. Resolve each event on the action clock at its actual time, and keep it at that time exactly. Use the events for cuts, partners, sound and review.

Emit an event only when the selected outcome performs it. A declined or withdrawn handover emits no grip closure, taking or release.

## Outcome as input

Take the outcome as input before geometry and forces are resolved. The caller supplies it or selects a declared rule over the participants' intents.

Check the realized geometry and forces against the selected outcome. Refuse an infeasible outcome and report the feasible range.

## Time scale

Derive duration and speed from body size. Express pace as Froude number v²/(g·l), with l the leg length (Alexander 1984).
