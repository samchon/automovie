# Geometry

`@automovie/geometry` owns deterministic math, certified numerics, curve, solid and garment-cut construction, static spatial queries, joint ranges, mass properties, dependency planning, and model and environment queries. The anatomical skeleton and body measurements belong to `@automovie/human`, clearance over time, contact mechanics and integration to `@automovie/physics`, and sessions and stores to `@automovie/compiler`.

| Task | Skill |
| --- | --- |
| Write or change a service, or its evidence statement | [Contracts](.agents/skills/contracts/SKILL.md) |
| Build, join, trim or query curves, surfaces, solids or garment cuts, resolve a layout or apply joint ranges | [Geometry](.agents/skills/geometry/SKILL.md) |
| Certify signs or roots, solve a linear system, or draw reproducible values | [Numerics](.agents/skills/numerics/SKILL.md) |
| Verify geometry, numerical bounds, edits or cost | [Verification](.agents/skills/verification/SKILL.md) |

[Write each operation](.agents/skills/contracts/clauses.md#no-subject-knowledge) for every hierarchy or shape its input can describe. Never add a construction, threshold or exception for one model, such as a cut for one collar, a join for one ear or a distance found by trial on one mesh.

- [Calculate as little as the picture needs](../../.agents/skills/optimization/work.md#method). Take stated dimensions as they are, build a form to the accuracy that is seen or touched, and certify a [sign](.agents/skills/numerics/SKILL.md#certify-a-sign) only where topology, contact or admission depends on it. Never build or measure what no view, contact or query reads.
- When a form fails, find the property that breaks the operation, such as surfaces that touch without crossing, a collapsed face or an open edge, and handle that property in every shape.
- Demand a property of a shape only in the calculation that needs it. A volume needs a closed solid, and a drawn surface does not.
- In shipped source, import no workspace package other than `@automovie/interface`, and no `node:` module or `three`. `@automovie/compiler` injects its contracts.
