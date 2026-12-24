# Kinematics

`@automovie/kinematics` turns authored motion declarations into time-continuous trajectories and prepared playback readers. It owns motion compilation, pose solves, shared clocks, path fitting, layered composition, retargeting, the ordering of simulations and checks of compiled motion. Physical laws belong to `@automovie/physics`, motion declarations to `@automovie/motions`, and sessions and stores to `@automovie/compiler`.

| Task | Skill |
| --- | --- |
| Write or change a service or public function, or its evidence statement | [Contracts](.agents/skills/contracts/SKILL.md) |
| Test a pass for generality, add an operation, bind a declaration, agree on time or join actions | [Motion compiler](.agents/skills/compiler/SKILL.md) |
| Solve poses, fit paths, choose a tolerance or retarget clips | [Motion solving](.agents/skills/solving/SKILL.md) |
| Check compiled motion, execution order or cost | [Verification](.agents/skills/verification/SKILL.md) |
| Solve a chain in closed form or apply joint ranges | [Chains](../geometry/.agents/skills/geometry/chains.md) |
| Project constraints, certify contact or integrate a simulation | [Dynamics](../physics/.agents/skills/dynamics/SKILL.md) |
| Certify signs or roots, or draw reproducible values | [Numerics](../geometry/.agents/skills/numerics/SKILL.md) |

- Let [no pass](.agents/skills/contracts/clauses.md#no-subject-knowledge) know an action, body part or human.
- Play every declaration as near as it can be played, and name in a finding what is missed and by how much. One faulty statement costs that statement alone, and the rest plays.
- In shipped source, import implementation code only from the public roots of `@automovie/physics` and `@automovie/geometry`, and no `node:` module or `three`. A body arrives as data, so never import `@automovie/human`. Never import `@automovie/compiler`, which injects its contracts.
