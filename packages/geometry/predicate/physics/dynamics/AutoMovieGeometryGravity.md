# src/physics/dynamics/AutoMovieGeometryGravity.ts#AutoMovieGeometryGravity.down

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns the canonical standard-gravity vector `(0, -9.80665, 0)` m/s^2 along canonical `-Y` (`3rd CGPM, 1901; ISO 80000-3`) in `src/physics/dynamics/AutoMovieGeometryGravity.ts` so every law, physics solver, and water or environment default reads one exact constant without caller-specific rules. Earlier checks verified exact constant value, `-Y` direction, and caller mutation isolation in `src/physics/dynamics/AutoMovieGeometryGravity.test.ts`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied in `AutoMovieGeometryGravity.ts`; returns `{ x: 0, y: -STANDARD_GRAVITY, z: 0 }` directly with zero arithmetic.
- Shape construction: Reviewed and inapplicable; constant vector builder.
- Spatial queries: Reviewed and inapplicable; no spatial query.
- Coupling: Reviewed and applied in closed form.
- Numerical decisions: Reviewed and applied; exact binary64 representation of `-9.80665` previously verified in `AutoMovieGeometryGravity.test.ts`.
- Approximation: Reviewed and inapplicable; exact SI constant.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless across requests with no shared mutable singleton; allocates a fresh `IAutoMovieVector3` on each call so caller mutations cannot affect later calls (`AutoMovieGeometryGravity.test.ts`). Direct constant construction builds no spatial, loft, winding, or skin index, and firsthand source audit confirms zero global, `WeakMap`, input-attached, or argument-passed caches.

- satisfied: true
