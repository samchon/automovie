# Geometry

`@automovie/geometry` owns deterministic math, certified numerics, curve, solid and garment-cut construction, static spatial queries, chain and joint-range solvers, mass properties, dependency planning, and model and environment queries. The anatomical skeleton and body measurements belong to `@automovie/human`, continuous clearance, contact mechanics and integration to `@automovie/physics`, and sessions and stores to `@automovie/compiler`.

| Task | Skill |
| --- | --- |
| Write or change a service, or its evidence statement | [Contracts](.agents/skills/contracts/SKILL.md) |
| Build, join, trim or query curves, surfaces, solids or garment cuts, or resolve a model or environment layout | [Geometry](.agents/skills/geometry/SKILL.md) |
| Solve a chain in closed form or apply joint ranges | [Chains](.agents/skills/geometry/chains.md) |
| Certify signs or roots, solve a linear system, or draw reproducible values | [Numerics](.agents/skills/numerics/SKILL.md) |
| Verify geometry, numerical bounds, edits or cost | [Verification](.agents/skills/verification/SKILL.md) |

- [Write each operation](.agents/skills/contracts/clauses.md#no-subject-knowledge) for every hierarchy or shape its input can describe.
- Leave out only the part that cannot be built, and give no value only when nothing remains.
- Demand a property of a shape only in the calculation that needs it. A volume needs a closed solid, and a drawn surface does not.
- In shipped source, import no workspace package other than `@automovie/interface`, and no `node:` module or `three`. Never import `@automovie/compiler`, which injects its contracts.
