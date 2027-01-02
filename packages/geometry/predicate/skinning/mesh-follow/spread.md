# src/skinning/mesh-follow/spread.ts#spread

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`src/internal/mesh-follow/operations/spreadMeshSheet.ts` starts at the caller's face and visits incident faces meeting the closed ball. The visitor can stop before expansion of the current face. The operation provides a static traversal and makes no physical contact decision.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Applied. A visitor accepting the seed costs one visit and zero projections, whereas materializing the reachable component first would visit every admitted face.
- Shape construction: Inapplicable. The supplied incidence table and positions define the surface.
- Spatial queries: Applied. Each expanded face opens its three incidence lists in corner order. The sum of their lengths bounds candidate checks. The insertion-ordered set gives at most one visitor call per admitted face. Rejected candidates can be projected again from another vertex.
- Coupling: Applied. The seed is admitted by the caller. All other admissions require both adjacency to the frontier and a squared distance at most the squared radius.
- Numerical decisions: Applied. `src/internal/mesh-follow/prepareMeshDistance.ts` bounds the rounded radius square by one relative epsilon plus a minimum subnormal. Overlap, including two zeros or infinities from squaring, uses `src/internal/surface-tree/withinSurfaceRadius.ts` with the original radius. It scales the integer residual and the squared significand to a common exponent and admits equality.
- Approximation: Applied. The triangle interval includes twice the squared projection allowance plus sixteen minimum subnormals. Each candidate comparison uses zero or one exact triangle projection. A rejected face cannot extend the frontier even when its rounded distance ties the rounded radius.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The incidence preparation is reused without a rebuild. Each traversal starts a new set and a single shares buffer. Changes to the radius, coordinates or early-stop callback therefore leave no previous frontier in the next walk. No persistent cache or mass-dependent state is involved.

- satisfied: true
