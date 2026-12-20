# Film

Film queries, rational frame timing, camera placement, take admission and the public compiler facade belong to `@automovie/film`.

Follow [compiler ownership](../../.agents/skills/project/SKILL.md#compiler-ownership) and the [development workflow](../../.agents/skills/development/workflow.md). Import workspace runtime code only through the public roots of `@automovie/geometry`, `@automovie/human`, `@automovie/interface`, `@automovie/kinematics`, `@automovie/physics`.

Keep calculations deterministic. Take all inputs explicitly and leave reuse decisions to the compiler database. Trace each result to a caller and verify the method against its source and tests before changing it. Follow [optimization](../../.agents/skills/optimization/SKILL.md).

Run focused suites from the workspace root with `pnpm --filter @automovie/film test <path>`. Use the shared [type check](../../.agents/skills/development/testing/SKILL.md#type-checking).
