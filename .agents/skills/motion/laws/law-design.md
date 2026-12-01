# Law design

An action law takes a body, parameters, skill, entry state and targets.

## What a law holds

A law holds only data: key poses, contacts, timing, transitions and its vocabulary. It composes the public motion commands and kernels through the grammar's operators, and builds its clock, base and parts from the public authoring owners.

A law implements no logic or algorithm of its own, such as a solver, search, bisection, scan, per-frame fit or tolerance. It calls no planner directly. When no public command expresses the act, the capability is missing from the package that owns the commands, and the law waits for it.

## Pose by time

Prepare a law once from its bound inputs. In `prepare(input) → timeFn(t)`, preparation binds the inputs and plans the motion: its events, contacts and constraints. `timeFn(t)` evaluates only the requested channels at second `t`. Prepare again when a bound input changes.

The law places keys only at its [events](#events-and-the-decisive-instant) and branch points. It passes each shared command its keys, goals and affected channels, and prepares an optional part only when it uses it. The command owns every solve, fit, search and blend within the authored window. [Unreal Motion Warping](https://dev.epicgames.com/documentation/unreal-engine/motion-warping-in-unreal-engine) and [Godot AnimationTree](https://docs.godotengine.org/en/stable/tutorials/animation/animation_tree.html) divide the work the same way.

Carry the displayed predecessor state through dependent phases, cuts and layers.

A sample depends on no hidden state, so repeated, shuffled and reverse-order reads at one second return one pose. It evaluates each requested channel from the prepared data and the channel's live inputs, such as a moving support or a tracked partner.

A channel's live inputs form no cycle. A performer reads another performer only through stages that precede its own. A goal never reads its target through the effector that holds it.

A take plays in real time. Preparation plus sampling every frame costs at most the take's duration on one core, and one sample leaves most of its frame's time for rendering.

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
