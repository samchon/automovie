# Kinematics

`@automovie/kinematics` turns authored motion declarations into certified, time-continuous trajectories and prepared playback readers. It owns motion compilation, decisive pose solves, shared-clock coordination, path fitting, layered composition, retargeting, simulation orchestration and checks of compiled motion. Simulation orchestration orders, binds and calls physics services. The physical laws of impact, flight, balance and cloth stay in `@automovie/physics`. Motion declarations belong to `@automovie/motions`, and sessions and stores to `@automovie/compiler`.

Apply these rules to every change in the package.

- Let no pass know an action, body part or human, under the [general engine](../../.agents/skills/project/SKILL.md#general-engine).
- Follow [compiler ownership](../../.agents/skills/project/SKILL.md#compiler-ownership) when declaring, computing or consuming a value.
- Import implementation packages only through their public roots, under the [package boundaries](../../.agents/skills/project/SKILL.md#packages).
- Choose and stage each calculation under [optimization](../../.agents/skills/optimization/SKILL.md).
- Where an open-source implementation exists, cite the implementation and tests that the optimization research read for each domain algorithm, solver and numerical coefficient, with its revision and source location, under [evidence](../../.agents/skills/development/foreign-source.md#evidence).

| Task | Skill |
| --- | --- |
| Write or change a service or public function, or its evidence statement | [Contracts](.agents/skills/contracts/SKILL.md) |
| Test a pass for generality, add an operation, bind a declaration, agree on time or preserve state through a cut | [Motion compiler](.agents/skills/compiler/SKILL.md) |
| Solve poses, fit paths, prepare playback or retarget clips | [Motion solving](.agents/skills/solving/SKILL.md) |
| Check compiled motion, execution plans, sharing and measured cost | [Kinematic verification](.agents/skills/verification/SKILL.md) |
| Solve a chain in closed form or apply joint ranges | [Chains](../geometry/.agents/skills/geometry/chains.md) |
| Project constraints, certify contact or integrate a simulation | [Dynamics](../physics/.agents/skills/dynamics/SKILL.md) |
| Certify binary64 signs, enclosures or roots, solve a linear system or draw reproducible values | [Numerics](../geometry/.agents/skills/numerics/SKILL.md) |
