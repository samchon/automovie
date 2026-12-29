# Assign responsibilities

Keep motion compilation and audits in Kinematics.

- Assemble rigs, compute forward kinematics, solve poses, synchronize clocks, set path timing and fit clips.
- Order staging passes, motion additions and simulations.
- Decide which compiled spans survive edits.
- Audit compiled motion for support, bearing, clearance, slip, chatter and interval coverage.

Delegate other work to the owners below. Move legacy implementations to their owners instead of extending them in Kinematics.

| Work | Owner |
| --- | --- |
| Motion declarations | Motions |
| Shapes, static queries at a pose, joint ranges, certified signs and roots, reproducible draws and general samplers | Geometry |
| Constraint projection, continuous clearance, contact mechanics and physical effects including particle and fluid playback | Physics |
| Shot cue binding | Film or Compiler |
| Sessions, memoization across requests and stores | Compiler |

## Boundaries and targets

In shipped source, import implementation code only through the public roots of `@automovie/geometry` and `@automovie/physics`. Never load `three` or `node:` modules in shipped source, even dynamically.

Receive bodies as data and let Compiler inject the contracts. Never import `@automovie/human`.

Keep compilation stateless across requests without module-level caches or `WeakMap`.

Accept progress and telemetry callbacks only through injected contracts. Read no ambient `globalThis` hooks in shipped source.
