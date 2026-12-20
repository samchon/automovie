# Geometry

Shared deterministic math and shape libraries, model queries and environment queries belong to `@automovie/geometry`.

Follow [compiler ownership](../../.agents/skills/project/SKILL.md#compiler-ownership) and the [development workflow](../../.agents/skills/development/workflow.md). Import shared types from `@automovie/interface`. Use the registration and read operations the compiler supplies. Never import the compiler runtime or keep a session cache here.

| Task | Skill |
| --- | --- |
| Resolve a model, a layout or an edit | [Model and environment queries](.agents/skills/compiler/SKILL.md) |
| Select geometry or place a moving assembly | [Construction optimization](.agents/skills/optimization/SKILL.md) |

Before changing a library, read the applicable [numerics](.agents/skills/numerics/SKILL.md), [geometry](.agents/skills/geometry/SKILL.md) or [dependency planning](.agents/skills/planning/SKILL.md) guidance. For shared joint and shape solvers follow [dynamics](../physics/.agents/skills/dynamics/SKILL.md).

Keep calculations deterministic. Take all inputs explicitly and leave reuse decisions to the compiler database. Trace each result to a caller and verify the method against its source and tests before changing it. Follow [optimization](../../.agents/skills/optimization/SKILL.md).

Run focused suites from the workspace root with `pnpm --filter @automovie/geometry test <path>`. Use the shared [type check](../../.agents/skills/development/testing/SKILL.md#type-checking).
