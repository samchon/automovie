# Geometry

`@automovie/geometry` owns AutoMovie's deterministic math, certified binary64 numerics, curve and solid construction, spatial queries, dependency planning, and model and environment queries. Keep generating laws as the source of truth; meshes, bounds and hulls are derived views with stated error budgets. Session caches and database state belong to `@automovie/compiler`.

Follow [compiler ownership](../../.agents/skills/project/SKILL.md#compiler-ownership) and the [development workflow](../../.agents/skills/development/workflow.md). Import shared types from `@automovie/interface`. Use the registration and read operations the compiler supplies. Never import the compiler runtime or keep a session cache here.

| Task | Skill |
| --- | --- |
| Resolve a model, an environment layout or an incremental edit | [Model and environment queries](.agents/skills/compiler/SKILL.md) |
| Build, join, trim or query curves, surfaces, solids or meshes | [Geometry](.agents/skills/geometry/SKILL.md) |
| Certify binary64 signs, enclosures, roots or reproducible draws | [Numerics](.agents/skills/numerics/SKILL.md) |
| Order shared calculations by declared dependencies | [Dependency planning](.agents/skills/planning/SKILL.md) |
| Select geometry, place a moving assembly or cut construction work | [Construction optimization](.agents/skills/optimization/SKILL.md) |
| Verify geometric correctness, numerical bounds and measured query cost | [Verification](.agents/skills/verification/SKILL.md) |
| Change shared joint or shape solvers | [Dynamics](../physics/.agents/skills/dynamics/SKILL.md) |

Keep calculations deterministic. Take all inputs explicitly and leave reuse decisions to the compiler database. Trace each result to a caller and verify the method against its source and tests before changing it. Follow [optimization](../../.agents/skills/optimization/SKILL.md).

Run focused suites from the workspace root with `pnpm --filter @automovie/geometry test <path>`. Use the shared [type check](../../.agents/skills/development/testing/SKILL.md#type-checking).
