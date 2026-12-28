---
name: mission
description: Defines geometry ownership, exclusions, target boundaries, statelessness and algorithmic cost strategy.
---

# Geometry mission

`@automovie/geometry` owns the deterministic math, shapes, model assembly, static queries and headless records shared by the packages above it.

## Ownership and exclusions

- Math: binary64 math, exact predicates, certified numerics, root isolation and linear and quadratic-program solves.
- Shapes: curves, lofts, constructive solid geometry, mesh winding, skinning, garment cuts, surface binding and static pattern wrapping.
- Models: model runtime, assembly of part models, joint ranges, mass properties, static layout and support-load relations, and dependency planning.
- Queries: static spatial queries and closed-form steady stream profiles.
- Records: headless codecs, digests, text ordering and retained capture-record readers required below `@automovie/render`.

| Owner | What belongs to it instead |
| --- | --- |
| `@automovie/human` | Anatomical modeling |
| `@automovie/physics` | Clearance over time, contact mechanics, coupled dynamics and simulation |
| `@automovie/render` | GPU pass planning and irradiance probe shading |
| `@automovie/film` | Broadcast loudness targets |
| `@automovie/compiler` | Sessions and cross-request stores |

## Boundaries and targets

- Write every operation for any hierarchy or shape its input can describe under [no subject knowledge](../contracts/clauses.md#ownership-and-demand). Never add a construction, threshold, substance entry or exception named for one model, body part or animal, such as a cut for one collar, a join for one ear or a distance found by trial on one mesh. Name shared material records by substance alone.
- Distinguish target ownership from legacy placement: any remaining non-geometry utility (such as film shading, GPU pass planning or species-named material entries) is a migration target for its owning package, never a precedent for adding more here.
- When a form fails, identify the geometric property that breaks the operation, such as tangent surfaces, a collapsed face or an open edge, and handle that property across every shape.
- Expose reusable prepared spatial, loft, winding and skin query structures through the public package root so downstream packages never import `src/internal/`.
- Keep every operation stateless across requests, with [no module-level cache or `WeakMap`](../../../../../.agents/skills/optimization/reuse.md#decide), and reuse a call-local scratch buffer only under those isolation rules.
- Keep one package-private declaration per file under `src/internal/` under the [layout rules](../../../../../.agents/skills/development/convention.md#layout). In shipped source, import no workspace package other than `@automovie/interface`, and never import or dynamically load `node:` or `three`; inject host-accelerated functions through `@automovie/compiler` or the caller.

## Algorithmic strategy

Build to the detail that views, contacts and queries require. Take stated dimensions as given.

- Require a shape property only for operations that depend on it. A volume needs a closed solid. A drawing can use an open surface.
- Compute only the mass properties and loads each query, balance or check needs, down to the affected parts. Reuse mass-independent shapes after a mass edit.
- [Verify](../verification/SKILL.md) which queries run and which measurements change.
