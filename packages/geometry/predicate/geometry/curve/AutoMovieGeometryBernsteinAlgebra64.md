# src/geometry/curve/AutoMovieGeometryBernsteinAlgebra64.ts#AutoMovieGeometryBernsteinAlgebra64.choose

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`choose` forwards `(n, k)` to `src/internal/bernstein-polynomials/binomialCoefficient.ts#binomialCoefficient` and returns the binomial coefficient for integer indices admitted by the caller. It is the shared Bernstein algebra coefficient owner in Geometry and performs no animation, volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: Only one binomial coefficient is requested; the internal helper evaluates the multiplicative factorial quotient directly with no extra properties.
- Shape construction: Inapplicable; no geometric shape or face is constructed.
- Spatial queries: Inapplicable; no spatial search is involved.
- Coupling: `choose` is decoupled from polynomial construction and simply exposes the shared coefficient helper used by multiplication and elevation modules.
- Numerical decisions: Binary64 multiplications and divisions follow `binomialCoefficient.ts`; callers own finite representability of factors as stated by the contract.
- Approximation: No approximation; the coefficient is computed by the exact integer formula in binary64 where representable.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless; no cache or preparation; every call recomputes the coefficient from its arguments.
- satisfied: true

# src/geometry/curve/AutoMovieGeometryBernsteinAlgebra64.ts#AutoMovieGeometryBernsteinAlgebra64.scalar

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`scalar` forwards scalar Bernstein coefficients and `t` to `src/internal/bernstein-polynomials/evaluateBernsteinScalar.ts#evaluateBernsteinScalar`, preserving supplied endpoints at `t=0` and `t=1` and returning `undefined` only for the out-of-contract empty array. It owns shared scalar Bernstein evaluation in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: Only the scalar polynomial value at `t` is requested; evaluation costs one pass over the coefficients.
- Shape construction: Inapplicable; no shape is built.
- Spatial queries: Inapplicable; direct polynomial evaluation.
- Coupling: Endpoint shortcuts are coupled with the De Casteljau evaluation so exact endpoint coefficients survive without interpolation error.
- Numerical decisions: Binary64 De Casteljau evaluation in `evaluateBernsteinScalar.ts`; no sampled fit or cubic replacement is used.
- Approximation: No approximation beyond binary64 rounding of the algebraic polynomial; no interpolation fit exists.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless; each call evaluates from the supplied array without retaining caches; shared evaluation is reused by Bernstein grid/facade modules through this single helper.
- satisfied: true

# src/geometry/curve/AutoMovieGeometryBernsteinAlgebra64.ts#AutoMovieGeometryBernsteinAlgebra64.value

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`value` forwards vector Bernstein coefficients and `t` to `src/internal/bernstein-polynomials/evaluateBernsteinVector.ts#evaluateBernsteinVector`, returning a fresh vector with copied exact endpoints. It owns shared vector Bernstein evaluation in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: Only the vector value at `t` is requested; evaluation visits each coefficient per component.
- Shape construction: Inapplicable; no shape or face is built.
- Spatial queries: Inapplicable; direct polynomial evaluation.
- Coupling: The three coordinates share the same De Casteljau blend so the returned vector is consistent; endpoint copies avoid aliasing borrowed controls.
- Numerical decisions: Binary64 De Casteljau arithmetic per coordinate in `evaluateBernsteinVector.ts`.
- Approximation: No fit or sampled approximation; only binary64 rounding of the algebraic polynomial.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless; no cache or retained state; the helper is the single shared vector evaluator reused by subdivision/grid/facade operations.
- satisfied: true

# src/geometry/curve/AutoMovieGeometryBernsteinAlgebra64.ts#AutoMovieGeometryBernsteinAlgebra64.tangent

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`tangent` forwards vector coefficients and optional scale to `src/internal/bernstein-polynomials/differentiateBernsteinVector.ts#differentiateBernsteinVector`, returning the exact derivative polynomial scaled by the caller's factor. It owns vector Bernstein differentiation in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: The caller requests the differentiated vector polynomial; the helper consumes `n-1` differences for degree `n-1`.
- Shape construction: Inapplicable; no shape is constructed.
- Spatial queries: Inapplicable; direct coefficient algebra.
- Coupling: Degree reduction and the scale factor (`n * scale` per coefficient) are coupled in one pass so the derivative polynomial matches the original chart scaling.
- Numerical decisions: Binary64 differences and multiplications per component; a constant returns an empty array as documented.
- Approximation: No approximation; differentiation preserves the algebraic polynomial before binary64 rounding.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless; no cached derivative; all consumers call the shared helper with fresh coefficient arrays.
- satisfied: true

# src/geometry/curve/AutoMovieGeometryBernsteinAlgebra64.ts#AutoMovieGeometryBernsteinAlgebra64.dScalar

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`dScalar` forwards scalar coefficients and optional scale to `src/internal/bernstein-polynomials/differentiateBernsteinScalar.ts#differentiateBernsteinScalar`, returning the derivative coefficients or the zero constant for constants. It owns scalar Bernstein differentiation in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: Only derivative coefficients are requested; work is linear in degree.
- Shape construction: Inapplicable; no shape is constructed.
- Spatial queries: Inapplicable; direct coefficient algebra.
- Coupling: The per-coefficient degree factor and caller scale are applied together, preserving chart units.
- Numerical decisions: Binary64 differences/scaling in `differentiateBernsteinScalar.ts`; constants return `[0]`.
- Approximation: No approximation beyond binary64 rounding.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless; derivative arrays are freshly allocated per call and no cache is retained.
- satisfied: true

# src/geometry/curve/AutoMovieGeometryBernsteinAlgebra64.ts#AutoMovieGeometryBernsteinAlgebra64.elevateScalar

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`elevateScalar` forwards scalar coefficients and target degree to `src/internal/bernstein-polynomials/elevateBernsteinScalar.ts#elevateBernsteinScalar`, raising degree without changing the polynomial and rejecting reductions. It owns scalar degree elevation in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: Only the elevated coefficient array is requested; each elevation step costs linear time in the current degree.
- Shape construction: Inapplicable; no geometric shape is built.
- Spatial queries: Inapplicable; direct coefficient algebra.
- Coupling: Repeated elevation steps are coupled linearly to preserve the same algebraic polynomial; a requested degree below the input is rejected by the helper.
- Numerical decisions: Binary64 convex-combination recurrence `((n-k)/n)c + (k/n)c` per degree step.
- Approximation: No approximation; degree elevation preserves the algebraic polynomial before binary64 rounding.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless; allocates new arrays per call, no cache or shared mutation.
- satisfied: true

# src/geometry/curve/AutoMovieGeometryBernsteinAlgebra64.ts#AutoMovieGeometryBernsteinAlgebra64.elevate

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`elevate` forwards vector coefficients and target degree to `src/internal/bernstein-polynomials/elevateBernsteinVector.ts#elevateBernsteinVector`, raising each coordinate to the common degree. It owns vector Bernstein degree elevation in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: The caller requests one common-degree vector polynomial; each coordinate is elevated to the target degree.
- Shape construction: Inapplicable; no shape is built.
- Spatial queries: Inapplicable; direct coefficient algebra.
- Coupling: All three components share the same elevated degree; helper rejects target degrees below the input degree.
- Numerical decisions: Binary64 convex combinations in `elevateBernsteinVector.ts`.
- Approximation: No approximation; polynomial values are preserved before rounding.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless; fresh arrays per call, no retained cache.
- satisfied: true

# src/geometry/curve/AutoMovieGeometryBernsteinAlgebra64.ts#AutoMovieGeometryBernsteinAlgebra64.product

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`product` forwards two scalar coefficient arrays to `src/internal/bernstein-polynomials/multiplyBernsteinScalar.ts#multiplyBernsteinScalar`, multiplying polynomials through binomial-weighted convolution. It owns scalar Bernstein multiplication in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: Only the product coefficient array is requested; convolution costs `O(degA * degB)` coefficients.
- Shape construction: Inapplicable; no shape is built.
- Spatial queries: Inapplicable; coefficient algebra only.
- Coupling: Binomial coefficients from `binomialCoefficient.ts` couple with coefficient products so the Bernstein product is exact before rounding.
- Numerical decisions: Binary64 accumulation of scaled products in `multiplyBernsteinScalar.ts`.
- Approximation: No approximation; algebraic product preserves polynomial equality before rounding.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless; no prepared multiplication table or cache retained between calls.
- satisfied: true

# src/geometry/curve/AutoMovieGeometryBernsteinAlgebra64.ts#AutoMovieGeometryBernsteinAlgebra64.productV

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`productV` forwards scalar and vector polynomials to `src/internal/bernstein-polynomials/multiplyBernsteinVector.ts#multiplyBernsteinVector`, multiplying each vector coordinate by the scalar polynomial. It owns scalar-times-vector Bernstein multiplication in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: Only the scaled vector polynomial is requested; each of three coordinates performs the scalar convolution.
- Shape construction: Inapplicable; no shape is built.
- Spatial queries: Inapplicable; direct coefficient algebra.
- Coupling: The scalar polynomial multiplies all coordinates with the same binomial weighting so the resulting path stays coherent.
- Numerical decisions: Binary64 products and sums per `multiplyBernsteinVector.ts`.
- Approximation: No approximation beyond binary64 rounding.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless; fresh result only, no retained state.
- satisfied: true

# src/geometry/curve/AutoMovieGeometryBernsteinAlgebra64.ts#AutoMovieGeometryBernsteinAlgebra64.add

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`add` forwards two vector coefficient arrays and optional factor to `src/internal/bernstein-polynomials/addBernsteinVector.ts#addBernsteinVector`, elevating to the common degree and adding the scaled second polynomial. It owns vector Bernstein addition in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: The caller requests the summed vector polynomial; differing degrees require elevation to the maximum degree.
- Shape construction: Inapplicable; no shape is built.
- Spatial queries: Inapplicable; coefficient algebra only.
- Coupling: Degree elevation is coupled with the vector addition so both polynomials represent the same degree before summing.
- Numerical decisions: Binary64 elevation/sum terms in `addBernsteinVector.ts`.
- Approximation: No approximation; algebraic sum before binary64 rounding.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless; newly allocated coefficient arrays, no cross-call cache.
- satisfied: true

# src/geometry/curve/AutoMovieGeometryBernsteinAlgebra64.ts#AutoMovieGeometryBernsteinAlgebra64.addS

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`addS` forwards scalar arrays and optional factor to `src/internal/bernstein-polynomials/addBernsteinScalar.ts#addBernsteinScalar`, elevating to a common degree before summing. It owns scalar Bernstein addition in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: Only the scalar sum coefficients are requested; elevation plus addition is linear in the maximum degree.
- Shape construction: Inapplicable; no shape is built.
- Spatial queries: Inapplicable; coefficient algebra only.
- Coupling: Degree elevation is computed first so the scaled second polynomial is aligned with the first.
- Numerical decisions: Binary64 combinations in `addBernsteinScalar.ts`.
- Approximation: No approximation beyond binary64 rounding.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless; no retained coefficients or cache.
- satisfied: true

# src/geometry/curve/AutoMovieGeometryBernsteinAlgebra64.ts#AutoMovieGeometryBernsteinAlgebra64.scale

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`scale` forwards vector coefficients and scalar factor to `src/internal/bernstein-polynomials/scaleBernsteinVector.ts#scaleBernsteinVector`, multiplying each vector coefficient without changing degree. It owns vector Bernstein scaling in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: Only the scaled vector coefficients are requested; one multiplication per component per coefficient.
- Shape construction: Inapplicable; no shape is built.
- Spatial queries: Inapplicable; coefficient algebra only.
- Coupling: All coordinates share the same factor and preserve degree and control identity.
- Numerical decisions: Binary64 multiplications in `scaleBernsteinVector.ts`.
- Approximation: No approximation beyond binary64 rounding.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless; fresh result arrays, no cache.
- satisfied: true
