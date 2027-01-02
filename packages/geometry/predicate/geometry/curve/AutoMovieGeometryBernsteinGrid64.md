# src/geometry/curve/AutoMovieGeometryBernsteinGrid64.ts#AutoMovieGeometryBernsteinGrid64.hermite

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`hermite` forwards endpoint paths, derivative paths and chart length to `src/internal/bernstein-polynomials/prepareBernsteinHermiteGrid.ts#prepareBernsteinHermiteGrid`, building four longitudinal Bernstein rows while retaining inner cross-path coefficients. It owns shared Bernstein Hermite-grid construction in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: The caller requests one four-row grid; construction combines endpoint values/derivatives with the chart `length` once per row/control.
- Shape construction: The helper forms the cubic Hermite controls from supplied endpoints and derivatives, preserving complete cross-path coefficient arrays rather than sparse samples; `length` scales derivative terms as declared.
- Spatial queries: Inapplicable; no spatial structure is built.
- Coupling: Endpoint values and derivatives are coupled through the Hermite basis so the grid rows evaluate to the supplied endpoint paths and slopes.
- Numerical decisions: Binary64 combinations per control and coordinate; no sampled fitting is used.
- Approximation: No approximation; the constructed grid is the algebraic Hermite polynomial before binary64 rounding.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless; grid arrays are built once for the caller and no hidden cache or global state exists.
- satisfied: true

# src/geometry/curve/AutoMovieGeometryBernsteinGrid64.ts#AutoMovieGeometryBernsteinGrid64.gridValue

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`gridValue` forwards a grid and outer parameter `t` to `src/internal/bernstein-polynomials/evaluateBernsteinGrid.ts#evaluateBernsteinGrid`, evaluating the outer parameter while keeping full cross-path coefficients. It owns shared Bernstein-grid evaluation in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: Only the cross-path polynomial at `t` is requested; each of four rows is blended per inner coefficient.
- Shape construction: Inapplicable; no mesh or shape is constructed, only polynomial-row evaluation.
- Spatial queries: Inapplicable; direct evaluation.
- Coupling: Outer-parameter De Casteljau blending is coupled across all four rows so the result is a complete polynomial path.
- Numerical decisions: Binary64 evaluation per `evaluateBernsteinGrid.ts`.
- Approximation: No approximation; algebraic outer evaluation before rounding.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless; no caching of evaluated grids or rows.
- satisfied: true

# src/geometry/curve/AutoMovieGeometryBernsteinGrid64.ts#AutoMovieGeometryBernsteinGrid64.gridTangent

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`gridTangent` forwards a grid and optional physical scale to `src/internal/bernstein-polynomials/differentiateBernsteinGrid.ts#differentiateBernsteinGrid`, differentiating outer rows and applying the scale. It owns shared Bernstein-grid differentiation in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: Only the differentiated grid is requested; each row is differentiated once with the supplied scale.
- Shape construction: Inapplicable; no shape built, only row coefficient algebra.
- Spatial queries: Inapplicable; direct algebra.
- Coupling: Degree reduction and the physical scale are coupled per row so derivative rows share the requested chart units.
- Numerical decisions: Binary64 differences/scaling in `differentiateBernsteinGrid.ts`.
- Approximation: No approximation; derivative preserves algebraic rows before rounding.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless; fresh derivative grid per call, no retained state.
- satisfied: true
