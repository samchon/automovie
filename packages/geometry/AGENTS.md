# Geometry

`@automovie/geometry` owns deterministic binary64 math, exact predicates, certified numerics, curves, lofts, constructive solid geometry, mesh winding, skinning, garment cuts, surface binding and static pattern wrapping, linear and quadratic-program solves, static spatial queries, joint ranges, mass properties, model runtime, static layout and support-load relations, closed-form steady stream profiles, dependency planning, and shared headless codecs, digests, text ordering and retained capture-record readers required across layers below `@automovie/render`. Anatomical modeling belongs to `@automovie/human`, clearance over time, contact mechanics, coupled dynamics and simulation to `@automovie/physics`, GPU pass planning and irradiance probe shading to `@automovie/render`, broadcast loudness targets to `@automovie/film`, and sessions and cross-request stores to `@automovie/compiler`.

| Task | Skill |
| --- | --- |
| Write or change a service, or its evidence statement | [Contracts](.agents/skills/contracts/SKILL.md) |
| Build, join, trim or query curves, surfaces, solids or garment cuts, resolve a layout or apply joint ranges | [Geometry](.agents/skills/geometry/SKILL.md) |
| Certify signs or roots, solve a linear system, or draw reproducible values | [Numerics](.agents/skills/numerics/SKILL.md) |
| Verify geometry, numerical bounds, edits or cost | [Verification](.agents/skills/verification/SKILL.md) |

[Write each operation](.agents/skills/contracts/clauses.md#no-subject-knowledge) for every hierarchy or shape its input can describe. Never add a construction, threshold, substance entry or exception named for one model, body part or animal, such as a cut for one collar, a join for one ear or a distance found by trial on one mesh. Name shared material records by substance, never by body part or animal.

- [Calculate as little as the picture needs](../../.agents/skills/optimization/work.md#method). Take stated dimensions as they are, build a form to the accuracy that is seen or touched, and certify a [sign](.agents/skills/numerics/SKILL.md#certify-a-sign) only where topology, contact or admission depends on it. Never build or measure what no view, contact or query reads.
- When a form fails, find the geometric property that breaks the operation, such as tangent surfaces, a collapsed face or an open edge, and handle that property in every shape.
- Demand a property of a shape only in the calculation that needs it. A volume needs a closed solid, and a drawn surface does not.
- Expose reusable prepared query structures through the public package root so downstream packages never import `src/internal/`. Keep every operation stateless across requests, with [no module-level cache or `WeakMap`](../../.agents/skills/optimization/reuse.md#decide), and reuse a call-local scratch buffer only under those [isolation rules](../../.agents/skills/optimization/reuse.md#decide).
- Keep one package-private declaration per file under `src/internal/` under the [layout rules](../../.agents/skills/development/convention.md#layout). In shipped source, import no workspace package other than `@automovie/interface`, and never import or dynamically load a `node:` module or `three`; inject any host-accelerated function through `@automovie/compiler` or the caller. `@automovie/compiler` injects its contracts.
