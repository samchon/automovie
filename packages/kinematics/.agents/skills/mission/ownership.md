# Assign responsibilities

Keep motion compilation and audits in Kinematics.

- Assemble rigs, compute forward kinematics, solve poses, synchronize clocks, set path timing and fit clips.
- Order staging passes, motion additions and attachment changes.
- Identify the dependencies and validity of compiled spans. Let Compiler retain and invalidate them across requests.
- Audit compiled motion for target fidelity, requested clearance, slip, chatter and interval coverage.

Delegate other work to the owners below. Move legacy implementations to their owners instead of extending them in Kinematics.

| Work | Owner |
| --- | --- |
| Reusable action declarations and timing dependencies | Motions |
| Shapes, static queries at a pose, joint ranges, certified signs and roots, reproducible draws and general samplers | Geometry |
| Requested geometric measurements and clearance witnesses | Physics |
| Shot cue timing and placement in the edit | Film |
| Binding SDK requests to the declared shot and its inputs | Compiler |
| Sessions, memoization across requests and stores | Compiler |

## Loose parts

Use local curves for secondary motion. On release preserve the outgoing pose and follow the authored path. Report unavailable frames with affected intervals. Preserve partial results and findings.

## Placement continuity

Check holder custody, transforms and motion between placements in Kinematics. Use Render observations for inspection. Install the default check in Compiler. In Film, compare requested channels on either side of a cut against their declared tolerances.

Exclude steps across cuts and declared breaks. Report unobserved custody or placement as unsupported. Fail a transform check when the observer reports a missing or noninvertible transform. Report a step as unsupported if either endpoint transform is unavailable or noninvertible.

## Boundaries and targets

- In shipped source, import implementation code only through the public roots of `@automovie/geometry` and `@automovie/physics`. Never import `@automovie/human`, `three` or `node:` modules, even dynamically.
- Receive bodies as data and accept host, progress and telemetry callbacks only through contracts injected by Compiler. Read no ambient `globalThis` hooks in shipped source.
- Keep compilation stateless across requests under the [storage rules](../../../../../.agents/skills/optimization/reuse.md#decide).
