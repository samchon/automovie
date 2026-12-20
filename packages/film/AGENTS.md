# Film

Film queries, rational frame timing, camera placement and take admission belong to `@automovie/film`. The [executable SDK](../compiler/AGENTS.md) exposes film operations through `@automovie/compiler` and registers film queries on first use.

Follow [compiler ownership](../../.agents/skills/project/SKILL.md#compiler-ownership) and the [development workflow](../../.agents/skills/development/workflow.md). Import shared types from `@automovie/interface`. The compiler injects query registration and read operations. Never import its runtime. Import implementation code only through the public roots of `@automovie/geometry`, `@automovie/human`, `@automovie/kinematics`, `@automovie/physics`.

For framing, edits, sound and take admission, read [film composition](.agents/skills/composition/SKILL.md). For numerical decisions, read [numerics](../geometry/.agents/skills/numerics/SKILL.md).

Keep calculations deterministic. Take all inputs explicitly and leave reuse decisions to the compiler database. Trace each result to a caller and verify the method against its source and tests before changing it. Follow [optimization](../../.agents/skills/optimization/SKILL.md).

Run focused suites from the workspace root with `pnpm --filter @automovie/film test <path>`. Use the shared [type check](../../.agents/skills/development/testing/SKILL.md#type-checking).
