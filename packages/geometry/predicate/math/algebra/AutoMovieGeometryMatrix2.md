# src/math/algebra/AutoMovieGeometryMatrix2.ts#AutoMovieGeometryMatrix2.inverse

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns closed-form 2x2 row-major matrix inversion in `src/internal/matrix/matrix2/inverse.ts` without caller-specific rules. In Physics, `packages/physics/src/internal/garment-carry/prepareGarmentFaceLimit.ts` inverts the flat edges of each cloth face once. `measureGarmentStretch.ts` and `limitGarmentFace.ts` then apply that inverse to the three coordinates of the drawn edges. The caller refuses a face without area by the exact sign of the determinant before it asks for the inverse. Callers that solve for one right-hand side, such as `cutCross.ts` and `planEdgePoints.ts`, need no inverse. This caller has not run on this revision.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied; computes only the four inverse entries from one shared determinant without unused norms or condition numbers.
- Shape construction: Reviewed and inapplicable; scalar 2x2 algebra only.
- Spatial queries: Reviewed and inapplicable; no spatial structure exists.
- Coupling: Reviewed and applied via direct closed-form adjugate-over-determinant unrolling (4 muls, 1 sub, 4 divs, 2 negations) with no iterative solve.
- Numerical decisions: Reviewed and applied in `src/internal/matrix/matrix2/inverse.ts` and `exactMatrix.ts` (earlier result `58/58` across 15 files, after `9/58` baseline failures): adds exact bounded dyadic fallback for extreme and uncertain minors so representable `1e200`/`1e-200` and near-singular 2x2 matrices invert accurately (`AutoMovieGeometryMatrix2.test.ts`).
- Approximation: Reviewed and inapplicable; exact closed-form formula with bounded dyadic fallback.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless across requests; reads input rows without mutating them and allocates one fresh 2x2 mutable matrix per call (`AutoMovieGeometryMatrix2.test.ts`). Direct 11-flop evaluation builds no spatial, loft, winding, or skin index, and firsthand source audit of `AutoMovieGeometryMatrix2.ts` and `matrix2/inverse.ts` confirms zero global, `WeakMap`, input-attached, or argument-passed caches.

- satisfied: true
