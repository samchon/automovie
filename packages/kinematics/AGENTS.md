# Kinematics

`@automovie/kinematics` turns authored motion declarations into certified, time-continuous trajectories and prepared playback readers. It owns motion compilation, decisive pose solves, shared-clock coordination, path fitting, layered composition, retargeting, the ordering of simulations and checks of compiled motion. The physical laws of impact, flight, balance and cloth stay in `@automovie/physics`. Motion declarations belong to `@automovie/motions`, and sessions and stores to `@automovie/compiler`.

- Let [no pass](.agents/skills/contracts/clauses.md#no-subject-knowledge) know an action, body part or human.
- Play every declaration as near as it can be played, and name in a finding what is missed and by how much. Leave out only the statement that cannot be read.
- [Cite](../../.agents/skills/development/foreign-source.md#evidence) the source of each domain algorithm, solver and numerical coefficient.
- In shipped source, import implementation code only from the public roots of `@automovie/physics` and `@automovie/geometry`, and no `node:` module or `three`. A body arrives as data, so never import `@automovie/human`. The compiler reaches this package through the registration and read contracts of `interface` that it injects. Never import `@automovie/compiler`.

| Task | Skill |
| --- | --- |
| Write or change a service or public function, or its evidence statement | [Contracts](.agents/skills/contracts/SKILL.md) |
| Test a pass for generality, add an operation, bind a declaration, agree on time or preserve state through a cut | [Motion compiler](.agents/skills/compiler/SKILL.md) |
| Solve poses, fit paths, prepare playback or retarget clips | [Motion solving](.agents/skills/solving/SKILL.md) |
| Check compiled motion, execution plans, sharing and measured cost | [Kinematic verification](.agents/skills/verification/SKILL.md) |
| Solve a chain in closed form or apply joint ranges | [Chains](../geometry/.agents/skills/geometry/chains.md) |
| Project constraints, certify contact or integrate a simulation | [Dynamics](../physics/.agents/skills/dynamics/SKILL.md) |
| Certify binary64 signs, enclosures or roots, solve a linear system or draw reproducible values | [Numerics](../geometry/.agents/skills/numerics/SKILL.md) |
