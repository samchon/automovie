# Kinematics

`@automovie/kinematics` turns authored motion declarations into certified, time-continuous trajectories and prepared playback readers. It owns motion compilation, decisive pose solves, shared-clock coordination, path fitting, layered composition, retargeting, simulation orchestration and motion audits. Simulation orchestration orders, binds and calls physics services. The physical laws of impact, flight, balance and cloth stay in `@automovie/physics`. Motion declarations belong to `@automovie/motions`; sessions and stores belong to `@automovie/compiler`.

Follow [compiler ownership](../../.agents/skills/project/SKILL.md#compiler-ownership), the [package boundaries](../../.agents/skills/project/SKILL.md#packages) and the [development workflow](../../.agents/skills/development/workflow.md). Import implementation code only through the public roots of `@automovie/geometry`, `@automovie/human` and `@automovie/physics`.

| Task | Skill |
| --- | --- |
| Bind an action, agree on time or preserve state through a cut | [Motion compiler](.agents/skills/compiler/SKILL.md) |
| Choose poses, fit paths, retarget clips or prepare playback | [Motion optimization](.agents/skills/optimization/SKILL.md) |
| Verify kinematic correctness, execution plans, sharing and measured cost | [Verification](.agents/skills/verification/SKILL.md) |
| Check a composed action against its observable promise | [Motion verification](../motions/.agents/skills/verification/SKILL.md) |
| Solve a chain in closed form or apply joint ranges | [Chains](../geometry/.agents/skills/geometry/chains.md) |
| Project constraints, certify contact or integrate a simulation | [Dynamics](../physics/.agents/skills/dynamics/SKILL.md) |
| Certify binary64 signs, enclosures, roots or reproducible draws | [Numerics](../geometry/.agents/skills/numerics/SKILL.md) |

Follow [optimization](../../.agents/skills/optimization/SKILL.md), its [order rule](../../.agents/skills/optimization/work.md#order), [evidence](../../.agents/skills/project/SKILL.md#evidence) and [repair](../../.agents/skills/development/repair.md#before-editing) for every calculation.

Run focused suites under the [local run rules](../../.agents/skills/development/testing/running.md#local-runs). Use the [test ttsc watch](../../.agents/skills/development/testing/SKILL.md#type-checking).
