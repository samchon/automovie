# src/geometry/curve/AutoMovieGeometryBernsteinSubdivision64.ts#AutoMovieGeometryBernsteinSubdivision64.split

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`split` forwards vector coefficients and `t` to `src/internal/bernstein-polynomials/splitBernsteinVector.ts#splitBernsteinVector`, returning the two De Casteljau children with exact endpoint restrictions. It owns shared vector Bernstein subdivision in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: The caller requests two child polynomials; De Casteljau forms both children in one triangular pass.
- Shape construction: Inapplicable; no geometric shape is built.
- Spatial queries: Inapplicable; coefficient algebra only.
- Coupling: Both children are coupled through the shared De Casteljau levels so their common split point matches exactly before rounding.
- Numerical decisions: Binary64 affine blends per `splitBernsteinVector.ts`, preserving exact `t=0`/`t=1` endpoint restrictions.
- Approximation: No approximation beyond binary64 rounding; no degree reduction or fit.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless; fresh child arrays, no cached De Casteljau table.
- satisfied: true

# src/geometry/curve/AutoMovieGeometryBernsteinSubdivision64.ts#AutoMovieGeometryBernsteinSubdivision64.splitS

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`splitS` forwards scalar coefficients and `t` to `src/internal/bernstein-polynomials/splitBernsteinScalar.ts#splitBernsteinScalar`, applying the same De Casteljau subdivision to scalars. It owns scalar Bernstein subdivision in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: Only two scalar child coefficient arrays are requested; linear triangular pass.
- Shape construction: Inapplicable; no shape built.
- Spatial queries: Inapplicable; direct algebra.
- Coupling: Child restrictions share the split point through the same blend levels.
- Numerical decisions: Binary64 affine blends in `splitBernsteinScalar.ts`.
- Approximation: No approximation beyond binary64 rounding.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless; no cached intermediate arrays across calls.
- satisfied: true

# src/geometry/curve/AutoMovieGeometryBernsteinSubdivision64.ts#AutoMovieGeometryBernsteinSubdivision64.restrict

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`restrict` forwards vector coefficients and ordered endpoints `a`, `b` to `src/internal/bernstein-polynomials/restrictBernsteinVector.ts#restrictBernsteinVector`, returning the exact algebraic restriction on `[a,b]`. It owns shared vector restriction in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: Only the restricted polynomial is requested; computed by two De Casteljau restrictions.
- Shape construction: Inapplicable; no shape built.
- Spatial queries: Inapplicable; coefficient algebra only.
- Coupling: Splitting at `a` then `b` couples the two restrictions so the child maps the subinterval while preserving the original chart authority.
- Numerical decisions: Binary64 De Casteljau operations in `restrictBernsteinVector.ts`; ordered-interval admission is caller-owned except the documented helper check.
- Approximation: No approximation beyond binary64 rounding; algebraic restriction preserves polynomial equality on the child domain.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless; new coefficient arrays per call, no cache.
- satisfied: true

# src/geometry/curve/AutoMovieGeometryBernsteinSubdivision64.ts#AutoMovieGeometryBernsteinSubdivision64.restrictS

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`restrictS` forwards scalar coefficients and `a`, `b` to `src/internal/bernstein-polynomials/restrictBernsteinScalar.ts#restrictBernsteinScalar`, preserving the original scalar chart authority. It owns scalar Bernstein restriction in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: Only the restricted scalar polynomial is requested; two De Casteljau cuts.
- Shape construction: Inapplicable; no shape built.
- Spatial queries: Inapplicable; coefficient algebra only.
- Coupling: The sequential split at `a` and `b` couples domain mapping with coefficient transformation.
- Numerical decisions: Binary64 De Casteljau operations in `restrictBernsteinScalar.ts`.
- Approximation: No approximation beyond binary64 rounding.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless; no retained state.
- satisfied: true

# src/geometry/curve/AutoMovieGeometryBernsteinSubdivision64.ts#AutoMovieGeometryBernsteinSubdivision64.thirds

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`thirds` forwards vector coefficients to `src/internal/bernstein-polynomials/thirdBernsteinVector.ts#thirdBernsteinVector`, partitioning the path into three consecutive exact parameter thirds. It owns shared three-way vector subdivision in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: The caller requests three consecutive child polynomials; one subdivision pass at `1/3` and `2/3` per component.
- Shape construction: Inapplicable; no shape built.
- Spatial queries: Inapplicable; coefficient algebra only.
- Coupling: The three children share boundary split points from the same De Casteljau computation.
- Numerical decisions: Binary64 De Casteljau ops in `thirdBernsteinVector.ts`.
- Approximation: No approximation beyond binary64 rounding; no sampling/fitting.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless; fresh child arrays, no retained cache.
- satisfied: true

# src/geometry/curve/AutoMovieGeometryBernsteinSubdivision64.ts#AutoMovieGeometryBernsteinSubdivision64.thirdsS

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`thirdsS` forwards scalar coefficients to `src/internal/bernstein-polynomials/thirdBernsteinScalar.ts#thirdBernsteinScalar`, partitioning the scalar path into three parameter thirds. It owns shared scalar three-way subdivision in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: Only three scalar child arrays are requested; two De Casteljau restrictions.
- Shape construction: Inapplicable; no shape built.
- Spatial queries: Inapplicable; coefficient algebra only.
- Coupling: Boundary split points couple the three children consistently.
- Numerical decisions: Binary64 De Casteljau ops in `thirdBernsteinScalar.ts`.
- Approximation: No approximation beyond binary64 rounding.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless; no cache or retained intermediate arrays.
- satisfied: true
