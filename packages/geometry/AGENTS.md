# Geometry

`@automovie/geometry` owns AutoMovie's deterministic math, certified binary64 numerics, curve and solid construction, spatial queries, chain and joint-range solvers, mass and centre-of-mass evaluators, dependency planning, and model and environment queries. Sessions, stores and database state belong to `@automovie/compiler`.

Follow [compiler ownership](../../.agents/skills/project/SKILL.md#compiler-ownership), the [package boundaries](../../.agents/skills/project/SKILL.md#packages) and the [development workflow](../../.agents/skills/development/workflow.md).

| Task | Skill |
| --- | --- |
| Resolve a model, an environment layout or an incremental edit | [Model and environment queries](.agents/skills/compiler/SKILL.md) |
| Build, join, trim or query curves, surfaces, solids or meshes, or solve joint chains | [Geometry](.agents/skills/geometry/SKILL.md) |
| Certify binary64 signs, enclosures, roots or reproducible draws | [Numerics](.agents/skills/numerics/SKILL.md) |
| Order shared calculations by declared dependencies | [Dependency planning](.agents/skills/planning/SKILL.md) |
| Select geometry, place a moving assembly or cut construction work | [Construction optimization](.agents/skills/optimization/SKILL.md) |
| Verify geometric correctness, numerical bounds and measured query cost | [Verification](.agents/skills/verification/SKILL.md) |

Follow [optimization](../../.agents/skills/optimization/SKILL.md), its [order rule](../../.agents/skills/optimization/work.md#order), [evidence](../../.agents/skills/project/SKILL.md#evidence) and [repair](../../.agents/skills/development/repair.md#before-editing) for every calculation.

Run focused suites under the [local run rules](../../.agents/skills/development/testing/running.md#local-runs). Use the [test ttsc watch](../../.agents/skills/development/testing/SKILL.md#type-checking).
