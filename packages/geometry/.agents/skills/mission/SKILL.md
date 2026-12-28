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

- [Calculate as little as the picture needs](../../../../../.agents/skills/optimization/work.md#method). Take stated dimensions as given, build a form to the accuracy that is seen or touched, and certify a [sign](../numerics/SKILL.md#certify-a-sign) only where topology, contact or admission depends on it. Never build or measure what no view, contact or query reads.
- Demand a property of a shape only in the calculation that needs it: a volume needs a closed solid, while a drawn surface does not.
- Skip mass aggregation for geometry or joints alone. Compute total mass, center of mass, inertia and loads only when a property query, balance or required check demands them, and reuse mass-independent shapes after mass-only edits.
- Prefer closed forms, recurrences, shared factorizations, basis reuse and error-bounded piecewise approximation over iterative search, and stop at the consumer's tolerance rather than machine precision.
- Share one topology and part-frame geometry across symmetric or repeated occurrences, prune with certified outward-rounded bounds before exact queries, and traverse active frontiers through compact adjacency.

Prove geometry laws, numerical certificates and operation counts under [Verification](../verification/SKILL.md).
