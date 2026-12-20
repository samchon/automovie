# Geometry

Shared deterministic math and shape libraries, the compiler database, model queries and environment queries belong to `@automovie/geometry`.

Follow [compiler ownership](../../.agents/skills/project/SKILL.md#compiler-ownership) and the [development workflow](../../.agents/skills/development/workflow.md). Import workspace runtime code only through the public roots of `@automovie/interface`.

Keep calculations deterministic. Take all inputs explicitly and leave reuse decisions to the compiler database. Trace each result to a caller and verify the method against its source and tests before changing it. Follow [optimization](../../.agents/skills/optimization/SKILL.md).

Run focused suites from the workspace root with `pnpm --filter @automovie/geometry test <path>`. Use the shared [type check](../../.agents/skills/development/testing/SKILL.md#type-checking).
