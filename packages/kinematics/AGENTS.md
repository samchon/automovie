# Kinematics

`@automovie/kinematics` compiles motion declarations into time-continuous trajectories, prepared playback readers and compiled-motion audits for any rig.

- Compile every motion and rig through the same general passes under [no subject knowledge](.agents/skills/contracts/clauses.md#ownership-and-demand), never adding a branch, constant or special case for one motion, body or fixture.
- Start from the declared path, cycle or base motion under [mission strategy](.agents/skills/mission/SKILL.md#algorithmic-strategy), solve only coupled constraints that joints, contacts or partners require, stop at the [tolerance](.agents/skills/solving/tolerances.md), and run zero solves during prepared reads.
- Isolate declaration faults to the offending statement so the rest plays, and keep compilation stateless across requests with [no module-level cache, `WeakMap`](../../.agents/skills/optimization/reuse.md#decide) or ambient `globalThis` hooks.
- Import implementation code only from the public roots of `@automovie/physics` and `@automovie/geometry`, and never import `@automovie/human`, `three` or `node:` in shipped source.

| Task | Skill |
| --- | --- |
| Check ownership, exclusions, target boundaries or algorithmic strategy | [Mission](.agents/skills/mission/SKILL.md) |
| Write or change a service, public function or evidence statement | [Contracts](.agents/skills/contracts/SKILL.md) |
| Test generality, add an operation, bind declarations, schedule clocks or join actions | [Motion compiler](.agents/skills/compiler/SKILL.md) |
| Change a staging pass or add staging state | [Passes of a staging](../compiler/.agents/skills/incremental/staging.md) |
| Solve poses, fit paths or clips, or judge pose and balance tolerances | [Motion solving](.agents/skills/solving/SKILL.md) |
| Verify compiled motion, execution order, edit reuse or operation counts | [Verification](.agents/skills/verification/SKILL.md) |
| Apply joint ranges | [Joint ranges](../geometry/.agents/skills/geometry/SKILL.md#joint-ranges) |
| Project constraints, check contact or run a simulation | [Dynamics](../physics/.agents/skills/dynamics/SKILL.md) |
| Certify signs or roots, or draw reproducible values | [Numerics](../geometry/.agents/skills/numerics/SKILL.md) |
