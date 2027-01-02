# src/geometry/primitive/AutoMovieGeometryAxisDirection.ts#AutoMovieGeometryAxisDirection.project

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`project` forwards `up`, `tangent` and optional `targetNorm` to `src/internal/axis-direction/projectAxisDirection.ts#projectAxisDirection`, returning the projected vector and norms used by axis admission. It owns the shared scale-safe direction projection in Geometry, imports only `@automovie/interface` plus internal helpers, and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: The caller requests the projection vector plus `normalNorm` and `targetNorm`; the ordinary path evaluates one dot/subtract/hypot sequence.
- Shape construction: Inapplicable; no shape is built.
- Spatial queries: Inapplicable; direct vector arithmetic replaces spatial search.
- Coupling: The projected vector, its norm and the target norm are computed together because callers normalize against them; the scale fallback recomputes all three when raw arithmetic underflows or would overflow.
- Numerical decisions: Ordinary magnitudes preserve the original operation order; huge inputs (`> MAX_VALUE/4`) or subnormal projected norms trigger max-component scaling before projection and `hypotBinary64`, preserving direction.
- Approximation: No approximation; scaling changes only representation, and the ordinary path is retained where safe.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless; all vectors and norms are local to the call, with no cache, preparation or module state.
- satisfied: true

# src/geometry/primitive/AutoMovieGeometryAxisDirection.ts#AutoMovieGeometryAxisDirection.unit

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`unit` forwards `vector` and optional `norm` to `src/internal/axis-direction/unitAxisDirection.ts#unitAxisDirection`, returning a unit direction or the input unchanged for zero norm. It owns scale-safe direction normalization in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: Only the normalized vector is requested; one norm check and scaling pass are performed.
- Shape construction: Inapplicable; no shape is built.
- Spatial queries: Inapplicable; direct arithmetic only.
- Coupling: When the supplied `norm` is ordinary and the magnitude within half the max double, the vector is scaled by `1/norm`; otherwise normalization is coupled to a recomputed scaled `hypotBinary64` to avoid overflow/subnormal loss.
- Numerical decisions: Zero `norm` returns the input for caller admission; subnormal/overflowing norms are measured on max-component-scaled coordinates before reciprocal scaling.
- Approximation: No approximation; scale changes preserve direction and return the exact zero input per contract.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless; no cache or retained state; every call computes from its arguments.
- satisfied: true

# src/geometry/primitive/AutoMovieGeometryAxisDirection.ts#AutoMovieGeometryAxisDirection.reflect

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`reflect` forwards `vector`, Householder `direction` and optional `squaredNorm` to `src/internal/axis-direction/reflectAxisDirection.ts#reflectAxisDirection`, returning the reflected vector. It owns the shared direction reflection in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: Only the reflected vector is requested; the ordinary path evaluates one dot, scale and subtract.
- Shape construction: Inapplicable; no shape is built.
- Spatial queries: Inapplicable; direct arithmetic only.
- Coupling: The squared norm of the normal governs whether the direct Householder formula can overflow; when it is subnormal/overflowing, reflection couples to `unitAxisDirection` and normalizes the normal first.
- Numerical decisions: The ordinary path is used only for safe `squaredNorm` and `maxDir <= sqrt(MAX_VALUE/3)`; a zero direction returns the input unchanged, and the fallback uses the unit normal with `hypotBinary64` scaling.
- Approximation: No approximation; the mathematical orthogonal reflection is preserved across scales.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless; only local vectors are allocated, with no cache or shared mutable preparation.
- satisfied: true
