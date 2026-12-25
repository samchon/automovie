# Kinematics

`@automovie/kinematics` turns motion declarations into time-continuous trajectories and prepared playback readers. It owns motion compilation, pose solves, shared clocks, path and clip fitting, additions to a motion, the ordering of simulations and checks of compiled motion. Physical laws belong to `@automovie/physics`, motion declarations to `@automovie/motions`, and sessions and stores to `@automovie/compiler`.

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

Compile every motion on every body by the same passes. [Never add](.agents/skills/contracts/clauses.md#no-subject-knowledge) a pass, branch, constant or option for one of them, such as a flight time for a jump, a foot rule for a walk or a weight that rescues one throw.

- [Calculate as little as the picture needs](../../.agents/skills/optimization/work.md#method). Play the declared path, cycle or base motion, lay the target on it, and solve only what the joints, contacts and partners then require. Never solve the force, balance or momentum of a motion that its path already shows, such as a flight or a swimming stroke.
- When a motion plays wrongly, find which general rule the passes miss, such as reach, a limit, a contact, balance or the agreement of clocks. Correct it for every rig, or [add an operation](.agents/skills/compiler/declarations.md#add-an-operation) that declares the outcome.
- A miss within the [tolerance](.agents/skills/solving/tolerances.md) adds no key, no round and no finding.
- A fault in a declaration costs at most the statement that holds it, and the rest plays.
- In shipped source, import implementation code only from the public roots of `@automovie/physics` and `@automovie/geometry`, and no `node:` module or `three`. A body arrives as data, so never import `@automovie/human`. `@automovie/compiler` injects its contracts.
