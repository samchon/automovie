# Assign responsibilities

Keep motion compilation and audits in Kinematics.

- Assemble rigs, compute forward kinematics, solve poses, synchronize clocks, set path timing and fit clips.
- Order staging passes, motion additions and simulations.
- Identify the dependencies and validity of compiled spans. Let Compiler retain and invalidate them across requests.
- Audit compiled motion for support, bearing, clearance, slip, chatter and interval coverage.

Delegate other work to the owners below. Move legacy implementations to their owners instead of extending them in Kinematics.

| Work | Owner |
| --- | --- |
| Reusable action declarations and timing dependencies | Motions |
| Shapes, static queries at a pose, joint ranges, certified signs and roots, reproducible draws and general samplers | Geometry |
| Physical constraint projection, continuous clearance, contact mechanics, physical durations and effects including particle and fluid playback | Physics |
| Shot cue timing and placement in the edit | Film |
| Binding SDK requests to the declared shot and its inputs | Compiler |
| Sessions, memoization across requests and stores | Compiler |

## Loose parts

In the staging report, list each declared part for which [Physics returned state](../../../../physics/.agents/skills/dynamics/loose-parts.md#report), in retained run order. Give the body, part and interval in the finished motion. Preserve partial results and findings.

Separately, when a previously carried body loses its last carrier, warn only for unsimulated loose matter with no anchor to a link. Never infer release from the absence of a simulation record.

## Placement continuity

Check holder custody, transforms and motion between placements in Kinematics. Use Render observations for inspection. Install the default check in Compiler. In Film, compare requested channels on either side of a cut against their declared tolerances.

Exclude steps across cuts and declared breaks. Report unobserved custody or placement as unsupported. Fail a transform check when the observer reports a missing or noninvertible transform. Report a step as unsupported if either endpoint transform is unavailable or noninvertible.

## Boundaries and targets

In shipped source, import implementation code only through the public roots of `@automovie/geometry` and `@automovie/physics`. Never load `three` or `node:` modules in shipped source, even dynamically.

Receive bodies as data and let Compiler inject the contracts. Never import `@automovie/human`.

Keep compilation stateless across requests without module-level caches or `WeakMap`.

Accept progress and telemetry callbacks only through injected contracts. Read no ambient `globalThis` hooks in shipped source.
