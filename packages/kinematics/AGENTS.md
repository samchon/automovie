# Kinematics

Motion queries, movement laws, path timing and motion audits belong to `@automovie/kinematics`.

Follow [compiler ownership](../../.agents/skills/project/SKILL.md#compiler-ownership) and the [development workflow](../../.agents/skills/development/workflow.md). Import shared types from `@automovie/interface`. The compiler injects query registration and read operations. Never import its runtime. Import implementation code only through the public roots of `@automovie/geometry`, `@automovie/human`, `@automovie/physics`.

For solvers, joint constraints and simulated motion, read [dynamics](../physics/.agents/skills/dynamics/SKILL.md) and [numerics](../geometry/.agents/skills/numerics/SKILL.md).

Keep calculations deterministic. Take all inputs explicitly and leave reuse decisions to the compiler database. Trace each result to a caller and verify the method against its source and tests before changing it. Follow [optimization](../../.agents/skills/optimization/SKILL.md).

Run focused suites from the workspace root with `pnpm --filter @automovie/kinematics test <path>`. Use the shared [type check](../../.agents/skills/development/testing/SKILL.md#type-checking).
