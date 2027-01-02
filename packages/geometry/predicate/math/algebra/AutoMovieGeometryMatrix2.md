# src/math/algebra/AutoMovieGeometryMatrix2.ts#AutoMovieGeometryMatrix2.inverse

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`inverse` forwards the 2x2 matrix to `src/internal/matrix/matrix2.ts#inverse`, returning a fresh adjugate-over-determinant inverse. It owns shared 2x2 matrix arithmetic in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: Only the inverse matrix is requested; four products/differences and one scalar division.
- Shape construction: Inapplicable; no geometric shape or face is constructed.
- Spatial queries: Inapplicable; no spatial search structure is used.
- Coupling: The adjugate and determinant are coupled through the single scalar division; singular matrices divide by zero into nonfinite entries as documented.
- Numerical decisions: Binary64 arithmetic in `src/internal/matrix/matrix2.ts`; no conditioning check or refusal is performed.
- Approximation: No approximation beyond binary64 rounding; callers needing singularity refusal check the exact determinant sign.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless; a fresh matrix is returned per call with no cache or retained state.
- satisfied: true
