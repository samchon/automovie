---
name: mission
description: Defines kinematics ownership, exclusions, target boundaries, purity and motion-compilation cost strategy.
---

# Kinematics mission

`@automovie/kinematics` turns motion declarations into time-continuous trajectories, prepared playback readers and compiled-motion audits for any rig.

## Ownership and exclusions

- Compilation: rig assembly, forward kinematics, motion compilation, staging play-loop and edit-reuse algorithms, additions and simulation ordering.
- Poses and time: pose solves, path timing, shared clocks and clip fitting.
- Checks: compiled-motion audits covering support, bearing, clearance, contact slip, chatter and spans.

| Owner | What belongs to it instead |
| --- | --- |
| `@automovie/geometry` | Shapes, static spatial queries at a given pose and general samplers |
| `@automovie/physics` | Continuous clearance, contact mechanics, particle, fluid and other physical effect laws |
| `@automovie/film`, `@automovie/compiler` | Shot cue binding |
| `@automovie/motions` | Motion declarations |
| `@automovie/compiler` | Cross-request sessions, memoization and stores |

## Boundaries and targets

- Compile every motion on every rig through the same general passes under [no subject knowledge](../contracts/clauses.md#ownership-and-demand). Never add a pass, branch, constant, option or special case for one motion, body or fixture, such as a flight time for a jump, a foot rule for a walk or a weight that rescues one throw.
- Distinguish target ownership from legacy modules: physical effect playback (particles, fluids) belongs in `@automovie/physics`, general random samplers belong in `@automovie/geometry`, and cue binding belongs in `@automovie/film` or `@automovie/compiler`; treat any legacy runtime here as a migration target rather than expanding it.
- When a motion plays wrongly, fix the missing general rule (such as reach, joint limits, contact, support bearing or clock agreement) for every rig, or [add an operation](../compiler/declarations.md#add-an-operation) declaring the outcome. When a declaration is physically impossible, return the nearest feasible motion with findings rather than weakening tolerances.
- Isolate declaration faults so a fault costs at most the statement that holds it and the rest plays.
- Keep compilation stateless across requests, with [no module-level cache or `WeakMap`](../../../../../.agents/skills/optimization/reuse.md#decide). Read no ambient `globalThis` hooks in shipped source; accept progress or telemetry callbacks only through injected contracts.
- In shipped source, import implementation code only from the public roots of `@automovie/physics` and `@automovie/geometry`, and never import or dynamically load `node:` or `three`. Every body arrives as data, so never import `@automovie/human`. `@automovie/compiler` injects its contracts.

## Algorithmic strategy

- Trace [demand](../compiler/SKILL.md#track-the-reads) across the staging. Never simulate force, balance or momentum to reproduce a prescribed path, cycle or base motion.
- [Solve](../solving/SKILL.md#poses) only for free joints and instants needed to correct unmet constraints. Stop at the [effective tolerance](../solving/tolerances.md).
- Prepare the curves and indexes before playback. [Verify](../verification/SKILL.md) edit reuse and time queries through compiled readers.
