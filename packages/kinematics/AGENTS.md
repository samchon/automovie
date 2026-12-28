# Kinematics

`@automovie/kinematics` turns motion declarations into time-continuous trajectories and prepared playback readers for any rig.

- Compilation: rig assembly, forward kinematics, motion compilation, staging play-loop and edit-reuse algorithms, additions and simulation ordering
- Poses and time: pose solves, path timing, shared clocks and clip fitting
- Checks: compiled-motion audits covering support, bearing, clearance and spans

| Owner | What belongs to it instead |
| --- | --- |
| `@automovie/geometry` | Shapes and spatial queries at a given pose |
| `@automovie/physics` | Continuous clearance, contact mechanics, particle, fluid and other physical effect laws |
| `@automovie/film`, `@automovie/compiler` | Shot cue binding |
| `@automovie/motions` | Motion declarations |
| `@automovie/compiler` | Cross-request sessions, memoization and stores |

| Task | Skill |
| --- | --- |
| Write or change a service or public function, or its evidence statement | [Contracts](.agents/skills/contracts/SKILL.md) |
| Test a pass for generality, add an operation, bind a declaration, agree on time or join actions | [Motion compiler](.agents/skills/compiler/SKILL.md) |
| Write or change a pass that compiles a staging, or add a kind of state | [Passes of a staging](../compiler/.agents/skills/incremental/staging.md) |
| Solve poses, fit paths or clips, or judge a miss | [Motion solving](.agents/skills/solving/SKILL.md) |
| Check compiled motion, execution order or cost | [Verification](.agents/skills/verification/SKILL.md) |
| Apply joint ranges | [Joint ranges](../geometry/.agents/skills/geometry/SKILL.md#joint-ranges) |
| Project constraints, check contact or run a simulation | [Dynamics](../physics/.agents/skills/dynamics/SKILL.md) |
| Certify signs or roots, or draw reproducible values | [Numerics](../geometry/.agents/skills/numerics/SKILL.md) |

Compile every motion on every rig through the same general passes. [Never add](.agents/skills/contracts/clauses.md#no-subject-knowledge) a pass, branch, constant, option or special case for one motion, body or fixture, such as a flight time for a jump, a foot rule for a walk or a weight that rescues one throw.

- [Calculate as little as the picture needs](../../.agents/skills/optimization/work.md#method). Play the declared path, cycle or base motion, lay the target on it, and solve only what joints, contacts and partners then require. Never solve force, balance or momentum for a motion whose path already shows it, such as a flight or swimming stroke.
- When a motion plays wrongly, find the general rule the passes miss, such as reach, a limit, a contact, support bearing or clock agreement. Fix it for every rig, or [add an operation](.agents/skills/compiler/declarations.md#add-an-operation) that declares the outcome.
- A miss within the [tolerance](.agents/skills/solving/tolerances.md) adds no key, no round and no finding.
- A fault in a declaration costs at most the statement that holds it, and the rest plays.
- Keep compilation stateless across requests, with [no module-level cache or `WeakMap`](../../.agents/skills/optimization/reuse.md#decide); cross-request caching belongs to `@automovie/compiler`. Read no ambient `globalThis` hooks in shipped source; accept progress or telemetry callbacks only through injected contracts.
- In shipped source, import implementation code only from the public roots of `@automovie/physics` and `@automovie/geometry`, and never import or dynamically load a `node:` module or `three`. A body arrives as data, so never import `@automovie/human`. `@automovie/compiler` injects its contracts.
