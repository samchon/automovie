# src/geometry/curve/AutoMovieGeometryCurve.ts#AutoMovieGeometryCurve.admitContourEvents64

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`admitContourEvents64`, `admitContourEventsResult64`, `refuseGeometry`, `readGeometryFailureReason`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `admitContourEvents64` (src/geometry/curve/AutoMovieGeometryCurve.ts:64) is decided by its arguments and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`admitContourEvents64`, `admitContourEventsResult64`, `refuseGeometry`, `readGeometryFailureReason`) was read in full. Method: deterministic bracket address validation and local quarantine of malformed critical-event declarations (`admitContourEventsResult64.ts`), throwing when a bracket does not reference ordered saved sections and recording local `unsupported` reasons for empty/duplicate names, out-of-bracket/`NaN` coordinates, invalid kinds/terminals, or invalid/repeated loop incidence. Holds no constants above 3 and no tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

src/geometry/curve/AutoMovieGeometryCurve.test.ts, 'verifies public curve cell triangulation, phase charts, Bernstein/Gregory evaluation, cubic roots and contour admission across scales', calls `admitContourEvents64` through the public namespace across scales `1e-2`, `1`, `1e2` and verifies thrown refusal on missing saved brackets.

- satisfied: true

# src/geometry/curve/AutoMovieGeometryCurve.ts#AutoMovieGeometryCurve.admitContourIntervals64

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`admitContourIntervals64`, `admitContourBrackets64`, `refuseGeometry`, `readGeometryFailureReason`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `admitContourIntervals64` (src/geometry/curve/AutoMovieGeometryCurve.ts:74) is decided by its arguments and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`admitContourIntervals64`, `admitContourBrackets64`, `refuseGeometry`, `readGeometryFailureReason`) was read in full. Method: deterministic per-slab incidence admission (`admitContourIntervals64.ts`), throwing on non-adjacent brackets and quarantining duplicate slabs, missing slabs, conflicting loop owners, or omitted loops as `supported: false` with explicit reasons without inferring continuations. Holds no constants above 3 and no tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

src/geometry/curve/AutoMovieGeometryCurve.test.ts, 'verifies public curve cell triangulation, phase charts, Bernstein/Gregory evaluation, cubic roots and contour admission across scales', calls `admitContourIntervals64` through the public namespace across scales `1e-2`, `1`, `1e2`.

- satisfied: true

# src/geometry/curve/AutoMovieGeometryCurve.ts#AutoMovieGeometryCurve.assertCurve64

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`assertCurve64`, `assertCurve64Count`, `AutoMovieGeometrySolidVector.dot`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `assertCurve64` (src/geometry/curve/AutoMovieGeometryCurve.ts:93) is decided by its arguments and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`assertCurve64`, `assertCurve64Count`, `AutoMovieGeometrySolidVector.dot`) was read in full. Method: structural and finite-arithmetic admission of analytic ovals, cubic Beziers, and polynomial/rational Bernstein curves (`assertCurve64.ts`), checking axis orthonormality within `64 * Number.EPSILON`, representably advancing phase sums, integer non-negative degrees, positive weights, and derived rational control cache consistency within `32 * Number.EPSILON * max(|q|, |alias|, Number.MIN_VALUE)`. Throws `Error` on any violation including `NaN`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

src/geometry/curve/AutoMovieGeometryCurve.test.ts, 'engine curve owners admit in-domain data and preserve caller isolation' and 'verifies public curve cell triangulation, phase charts, Bernstein/Gregory evaluation, cubic roots and contour admission across scales', call `assertCurve64` through the public namespace across scales `1e-2`, `1`, `1e2` and verify thrown refusal on invalid and `NaN` oval radii.

- satisfied: true

# src/geometry/curve/AutoMovieGeometryCurve.ts#AutoMovieGeometryCurve.assertCurveBoundary64

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`assertCurveBoundary64`, `assertCurve64`, `assertCurve64Count`, `AutoMovieGeometrySolidVector.dot`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `assertCurveBoundary64` (src/geometry/curve/AutoMovieGeometryCurve.ts:106) is decided by its arguments and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`assertCurveBoundary64`, `assertCurve64`, `assertCurve64Count`, `AutoMovieGeometrySolidVector.dot`) was read in full. Method: checks named cubic boundary identity, closed turn-unit section admission via `assertCurve64` (`64 * eps` / `32 * eps` bounds), unit phase sum `=== 1`, and matching `fullJ` derivative span count (`assertCurveBoundary64.ts`), throwing on any violation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

src/geometry/curve/AutoMovieGeometryCurve.test.ts, 'engine curve owners admit in-domain data and preserve caller isolation' and 'verifies public curve cell triangulation, phase charts, Bernstein/Gregory evaluation, cubic roots and contour admission across scales', call `assertCurveBoundary64` through the public namespace across scales `1e-2`, `1`, `1e2` and verify thrown refusal on mismatched `fullJ` counts.

- satisfied: true

# src/geometry/curve/AutoMovieGeometryCurve.ts#AutoMovieGeometryCurve.bicubicAtlasPlan64

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`bicubicAtlasPlan64`, `prepareBicubicAtlasBoundary64`, `boundBicubicSecondDerivatives64`, `AutoMovieGeometryBernsteinSubdivision64.split`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`bicubicAtlasPlan64`, `prepareBicubicAtlasBoundary64`, `boundBicubicSecondDerivatives64`) was read in full. Method: shared-budget adaptive Bernstein patch subdivision (`16`-control `4x4` bicubic patches, `Muu/8 + Muv/4 + Mvv/8 <= toleranceMm`, `0.5` midpoint splits) with canonical boundary conflict detection and `retain-coarse` or diagnostic-omission budget policies; throws on invalid/`NaN`/non-integer policy, tolerance, budgets or out-of-range control IDs.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/geometry/curve/AutoMovieGeometryCurve.test.ts across scales `0.1`, `1`, `10` plus `NaN` tolerance refusal.

- satisfied: true

# src/geometry/curve/AutoMovieGeometryCurve.ts#AutoMovieGeometryCurve.bicubicAtlasRegistry64

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`bicubicAtlasRegistry64`, `canonicalPhase64`, `partitionCanonicalBoundary64`, `roundDyadicQuotient`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`bicubicAtlasRegistry64`, `canonicalPhase64`, `roundDyadicQuotient`) was read in full. Method: collects exact IEEE-754 dyadic boundary phases (`1023`/`1075`/`52` binary64 exponent/mantissa fields) across all `4` patch sides, sorts by numeric value with exact BigInt dyadic tie-breaking, and tracks last-use indices and excessive-incidence diagnostics. No tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/geometry/curve/AutoMovieGeometryCurve.test.ts across scales `0.1`, `1`, `10`.

- satisfied: true

# src/geometry/curve/AutoMovieGeometryCurve.ts#AutoMovieGeometryCurve.bicubicAtlasVertex64

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`bicubicAtlasVertex64`, `atlasSampleSide`, `AutoMovieGeometryMath.overflowsBinary64`, `scale64`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`bicubicAtlasVertex64`, `atlasSampleSide`, `scale64`) was read in full. Method: allocates per-fan shared boundary or interior vertices in metres (`0.001` SI mm-to-m conversion) into the live chunk with `Number.MAX_SAFE_INTEGER` index guard and overflow refusal; no tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/geometry/curve/AutoMovieGeometryCurve.test.ts across scales `0.1`, `1`, `10`.

- satisfied: true

# src/geometry/curve/AutoMovieGeometryCurve.ts#AutoMovieGeometryCurve.compileNormalizedPhases64

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`compileNormalizedPhases64`, `admitNormalizedPhases64`, `refuseGeometry`, `readGeometryFailureReason`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `compileNormalizedPhases64` (src/geometry/curve/AutoMovieGeometryCurve.ts:188) is decided by its arguments and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`compileNormalizedPhases64`, `admitNormalizedPhases64`, `refuseGeometry`, `readGeometryFailureReason`) was read in full. Method: prefix-sum admission of a normalized `[0, 1]` piecewise phase partition (`admitNormalizedPhases64.ts`), requiring positive representably advancing steps and final sum within `64 * count * Number.EPSILON` of `1` before clamping the last knot to exact `1`. Throws `Error` on length mismatch, nonpositive/`NaN` widths, or out-of-tolerance totals.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

src/geometry/curve/AutoMovieGeometryCurve.test.ts, 'verifies public curve cell triangulation, phase charts, Bernstein/Gregory evaluation, cubic roots and contour admission across scales', calls `compileNormalizedPhases64` through the public namespace and verifies thrown refusal on `NaN` widths.

- satisfied: true

# src/geometry/curve/AutoMovieGeometryCurve.ts#AutoMovieGeometryCurve.computeContourNormals64

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`computeContourNormals64`, `AutoMovieGeometrySolidVector.cross`, `engineCurveMath64/{add,sub,scale}`, `hypotBinary64`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `computeContourNormals64` (src/geometry/curve/AutoMovieGeometryCurve.ts:201) is decided by its arguments and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`computeContourNormals64`, `AutoMovieGeometrySolidVector.cross`, `hypotBinary64`) was read in full. Method: area-weighted vertex normal accumulation summing unnormalized triangle cross products `(v1 - v0) x (v2 - v0)` and normalizing each vertex via `hypotBinary64`. A zero accumulated vector stays `[0, 0, 0]` without inventing a fallback normal. Holds no constants beyond `hypotBinary64` scaling exponents.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

src/geometry/curve/AutoMovieGeometryCurve.test.ts, 'verifies public curve cell triangulation, phase charts, Bernstein/Gregory evaluation, cubic roots and contour admission across scales', calls `computeContourNormals64` through the public namespace across scales `1e-2`, `1`, `1e2` and verifies `[0, 0, 0]` on degenerate collinear triangles.

- satisfied: true

# src/geometry/curve/AutoMovieGeometryCurve.ts#AutoMovieGeometryCurve.evaluateBernstein64

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`evaluateBernstein64`, `AutoMovieGeometryMath.overflowsBinary64`, `hypotBinary64`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `evaluateBernstein64` (src/geometry/curve/AutoMovieGeometryCurve.ts:223) is decided by its arguments and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`evaluateBernstein64`, `AutoMovieGeometryMath.overflowsBinary64`, `hypotBinary64`) was read in full. Method: de Casteljau evaluation and forward-difference differentiation (Farin *Curves and Surfaces for CAGD*) with homogeneous rescaling retry on intermediate overflow, rational quotient rule with overflow-safe divided form, and hybrid plane/axis replacement. Numerals `32` (`32 * eps` rational cache check) and `64` (`64 * eps` unit-axis check) are explicit binary64 admission bounds; invalid/`NaN` parameters, nonpositive weights, or overflow/underflow throw `Error`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

src/geometry/curve/AutoMovieGeometryCurve.test.ts, 'verifies public curve cell triangulation, phase charts, Bernstein/Gregory evaluation, cubic roots and contour admission across scales', calls `evaluateBernstein64` through the public namespace across scales `1e-2`, `1`, `1e2` and verifies thrown refusal on `NaN` parameter `t`.

- satisfied: true

# src/geometry/curve/AutoMovieGeometryCurve.ts#AutoMovieGeometryCurve.evaluateCurve64

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`evaluateCurve64`, `assertCurve64`, `evaluateBernstein64`, `locateSpan`, `cosBinary64`, `sinBinary64`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`evaluateCurve64`, `assertCurve64`, `evaluateBernstein64`, `cosBinary64`, `sinBinary64`) was read in full. Method: evaluates analytic ovals via deterministic `cosBinary64`/`sinBinary64` (`@reference` V8/fdlibm) or piecewise Bernstein curves via `locateSpan` + de Casteljau `evaluateBernstein64` scaled by piece width; throws on negative/`NaN`/out-of-range parameters, invalid curves (`assertCurve64`), overflow, or tangent underflow.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/geometry/curve/AutoMovieGeometryCurve.test.ts on analytic ovals and cubic Beziers across scales `0.1`, `1`, `10` plus `NaN` parameter refusal.

- satisfied: true

# src/geometry/curve/AutoMovieGeometryCurve.ts#AutoMovieGeometryCurve.evaluateHermiteGregory64

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`evaluateHermiteGregory64`, `cubicHermiteBasis`, `engineCurveMath64/{add,sub,scale}`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `evaluateHermiteGregory64` (src/geometry/curve/AutoMovieGeometryCurve.ts:260) is decided by its arguments and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`evaluateHermiteGregory64`, `cubicHermiteBasis`, `engineCurveMath64/{add,sub,scale}`) was read in full. Method: rational Coons–Gregory transfinite Hermite patch evaluation and analytic first partials (`evaluateHermiteGregory64.ts`; Gregory 1974, *Smooth Interpolation without Twist Constraints*) over `4` boundary edges on `[0, 1]^2`, using distance-weighted mixed corner twists with removable corner singularity (`denominator === 0` skip) and cubic Hermite basis coefficients (`6`, `12`). Throws `Error` when `edges.length !== 4` or `u`/`v` is outside `[0, 1]` (including `NaN`).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

src/geometry/curve/AutoMovieGeometryCurve.test.ts, 'verifies public curve cell triangulation, phase charts, Bernstein/Gregory evaluation, cubic roots and contour admission across scales', calls `evaluateHermiteGregory64` through the public namespace across scales `1e-2`, `1`, `1e2` and verifies thrown refusal on invalid edge count.

- satisfied: true

# src/geometry/curve/AutoMovieGeometryCurve.ts#AutoMovieGeometryCurve.evaluateImplicitProjection64

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`evaluateImplicitProjection64`, `firstImplicitRayRoot`, `AutoMovieGeometrySolidVector.dot`, `hypotBinary64`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`evaluateImplicitProjection64`, `firstImplicitRayRoot`, `hypotBinary64`) was read in full. Method: directional nearest-crossing search (`firstImplicitRayRoot`) along unit `direction` with `8 * eps` coordinate resolution and `64 * eps` level noise floor, propagating first and second parameter derivatives analytically via the implicit function theorem; throws with `16`-interval ray diagnostics on missing/tangential crossing or invalid/`NaN` inputs.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/geometry/curve/AutoMovieGeometryCurve.test.ts across scales `0.1`, `1`, `10` plus `NaN` distance refusal.

- satisfied: true

# src/geometry/curve/AutoMovieGeometryCurve.ts#AutoMovieGeometryCurve.generateContourLoft64

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`generateContourLoft64`, `prepareContourDocument64`, `sampleContourRing64`, `planContourSlabs64`, `planContourWalks64`, `prepareContourBoundaries64`, `tessellateContourStrip64`, `measureContourFace64`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`generateContourLoft64` and its contour loft helpers) was read in full. Method: fixed-seam minimum-area dynamic-programming contour tiling (`@reference` Fuchs, Kedem & Uselton 1977) with shared boundary refinement (`depth <= 30`), `0.001` SI mm-to-m scaling, and local quarantine of unsupported groups without inferring missing topology.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/geometry/curve/AutoMovieGeometryCurve.test.ts across scales `0.1`, `1`, `10`.

- satisfied: true

# src/geometry/curve/AutoMovieGeometryCurve.ts#AutoMovieGeometryCurve.generateSupportCurve64

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`generateSupportCurve64`, `boundSupportRadius`, `placeSectionPoint`, `cosBinary64`, `sinBinary64`, `hypotBinary64`, `powBinary64`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`generateSupportCurve64`, `boundSupportRadius`, `cosBinary64`, `sinBinary64`, `powBinary64`) was read in full. Method: closed planar cubic Hermite approximation of convex Fourier support functions `X(theta) = h n + h' t` using the `sqrt(2) * h^4 / 384` cubic Hermite error bound (`4`th derivative majorant) and `boundSupportRadius`; throws on invalid/`NaN` harmonics/spans/deviation or overflow.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/geometry/curve/AutoMovieGeometryCurve.test.ts across scales `0.1`, `1`, `10` plus `NaN` zeroth-cosine refusal.

- satisfied: true

# src/geometry/curve/AutoMovieGeometryCurve.ts#AutoMovieGeometryCurve.measureContourFace64

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`measureContourFace64`, `AutoMovieGeometrySolidVector.cross`, `engineCurveMath64/{sub,scale}`, `hypotBinary64`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `measureContourFace64` (src/geometry/curve/AutoMovieGeometryCurve.ts:331) is decided by its arguments and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`measureContourFace64`, `AutoMovieGeometrySolidVector.cross`, `hypotBinary64`) was read in full. Method: doubled triangle area `||(q - p) x (r - p)||` via `hypotBinary64` in millimetres squared and after SI millimetre-to-metre scaling `0.001` (`measureContourFace64.ts:22`). There is no tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

src/geometry/curve/AutoMovieGeometryCurve.test.ts, 'verifies public curve cell triangulation, phase charts, Bernstein/Gregory evaluation, cubic roots and contour admission across scales', calls `measureContourFace64` through the public namespace across scales `1e-2`, `1`, `1e2`, verifying exact `scale^2` and `1e-6 * scale^2` outputs.

- satisfied: true

# src/geometry/curve/AutoMovieGeometryCurve.ts#AutoMovieGeometryCurve.measureCubicCurveLength64

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`measureCubicCurveLength64`, `assertCurve64`, `cubicSpanDerivative64`, `measureCurveLengthQuadrature64`, `GAUSS_LEGENDRE_8`, `hypotBinary64`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`measureCubicCurveLength64`, `assertCurve64`, `measureCurveLengthQuadrature64`, `GAUSS_LEGENDRE_8`) was read in full. Method: adaptive 8-point Gauss-Legendre arc-length quadrature (`GAUSS_LEGENDRE_8`) halving each admitted cubic span until halving error fits its share of `deviationMm`; throws on invalid curves, nonpositive/non-finite deviation, or overflow.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/geometry/curve/AutoMovieGeometryCurve.test.ts across scales `0.1`, `1`, `10` plus infinite-deviation refusal.

- satisfied: true

# src/geometry/curve/AutoMovieGeometryCurve.ts#AutoMovieGeometryCurve.measureCurveLength64

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`measureCurveLength64`, `measureCurveLengthQuadrature64`, `GAUSS_LEGENDRE_8`, `hypotBinary64`, `refuseGeometry`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`measureCurveLength64`, `measureCurveLengthQuadrature64`, `GAUSS_LEGENDRE_8`) was read in full. Method: adaptive 8-point Gauss-Legendre arc-length quadrature (`depth <= 32` subdivision cap) over caller derivative pieces with structured refusal (`checked: true`) or throw on empty pieces, nonpositive/non-finite deviation, non-increasing domains, collapsed nodes, or overflow.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/geometry/curve/AutoMovieGeometryCurve.test.ts across scales `0.1`, `1`, `10` for both unchecked and checked overloads plus non-finite/empty refusal.

- satisfied: true

# src/geometry/curve/AutoMovieGeometryCurve.ts#AutoMovieGeometryCurve.nearestContourIntervals64

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`nearestContourIntervals64`, `AutoMovieGeometryBernsteinAlgebra64.value`, `AutoMovieGeometryContourSlit64.closest`, `hypotBinary64`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`nearestContourIntervals64`, `AutoMovieGeometryBernsteinAlgebra64.value`, `AutoMovieGeometryContourSlit64.closest`) was read in full. Method: greedy closest-pair matching of unused same-winding loops between consecutive sections using symmetric mean polyline distance (`hypotBinary64`), marking unmatched loops as `supported: false` with an explicit reason. No tolerance or unbounded iteration.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/geometry/curve/AutoMovieGeometryCurve.test.ts across scales `0.1`, `1`, `10`.

- satisfied: true

# src/geometry/curve/AutoMovieGeometryCurve.ts#AutoMovieGeometryCurve.planContourSlabs64

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`planContourSlabs64`, `admitContourIntervals64`, `explicitContourGroups64`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`planContourSlabs64`, `admitContourIntervals64`, `explicitContourGroups64`) was read in full. Method: admits interval declarations and maps each slab to explicit incidence groups preserving local unsupported diagnostics without inferring missing topology. Holds no constant above 3 and no tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/geometry/curve/AutoMovieGeometryCurve.test.ts across scales `0.1`, `1`, `10`.

- satisfied: true

# src/geometry/curve/AutoMovieGeometryCurve.ts#AutoMovieGeometryCurve.planContourWalks64

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`planContourWalks64`, `AutoMovieGeometryContourSlit64.join`, `pathNode`, `pathValue`, `hypotBinary64`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`planContourWalks64`, `AutoMovieGeometryContourSlit64.join`) was read in full. Method: freezes branch slit walks via `AutoMovieGeometryContourSlit64.join` in a path trie during `prepare` and expands them through shared ring refinements during `resolve`, throwing if `prepare` follows `resolve`, a branch walk was unprepared, or a sheet identity is missing.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/geometry/curve/AutoMovieGeometryCurve.test.ts across scales `0.1`, `1`, `10`.

- satisfied: true

# src/geometry/curve/AutoMovieGeometryCurve.ts#AutoMovieGeometryCurve.planLocalHermite64

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`planLocalHermite64`, `AutoMovieGeometryLocalHermiteField64.prepare`, `boundBicubicSecondDerivatives64`, `AutoMovieGeometryBernsteinSubdivision64.split`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`planLocalHermite64`, `boundBicubicSecondDerivatives64`, `AutoMovieGeometryBernsteinSubdivision64.split`) was read in full. Method: adaptive midpoint (`0.5`) subdivision of `4x4` tensor Hermite cells using exact Bernstein second-derivative norms (`Muu/8 + Muv/4 + Mvv/8 <= toleranceMm`) bounded by `maxCellsPerInterval`; throws on invalid/`NaN`/non-integer inputs and returns empty leaves with explicit reason on budget/arithmetic refusal.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/geometry/curve/AutoMovieGeometryCurve.test.ts across scales `0.1`, `1`, `10`, past-end empty plan, and `NaN` tolerance refusal.

- satisfied: true

# src/geometry/curve/AutoMovieGeometryCurve.ts#AutoMovieGeometryCurve.prepareBicubicAtlasBoundary64

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`prepareBicubicAtlasBoundary64`, `AutoMovieGeometryBernsteinAlgebra64.value`, `AutoMovieGeometryBernsteinSubdivision64.restrict`, `canonicalPhase64`, `roundDyadicQuotient`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`prepareBicubicAtlasBoundary64`, `canonicalPhase64`, `AutoMovieGeometryBernsteinSubdivision64.restrict`) was read in full. Method: union-find canonical control aliasing over `4`-control boundary authorities and exact IEEE-754 dyadic phase endpoints (`1023`/`1075`/`52`), recording conflicting corner authorities without mutating caller inputs; throws on malformed authority or binding definitions.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/geometry/curve/AutoMovieGeometryCurve.test.ts across scales `0.1`, `1`, `10`.

- satisfied: true

# src/geometry/curve/AutoMovieGeometryCurve.ts#AutoMovieGeometryCurve.prepareContourBoundaries64

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`prepareContourBoundaries64`, `refineContourInteractions64`, `AutoMovieGeometryMath.decomposeFiniteBinary64`, `hypotBinary64`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`prepareContourBoundaries64`, `refineContourInteractions64`) was read in full. Method: fixed-point shared-boundary interaction refinement (`depth <= 30`, `0.5` splits, exact `2^1074`-scaled BigInt orientation tests) before and after branch slit insertion, propagating ring `unsupported` statuses locally.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/geometry/curve/AutoMovieGeometryCurve.test.ts across scales `0.1`, `1`, `10`.

- satisfied: true

# src/geometry/curve/AutoMovieGeometryCurve.ts#AutoMovieGeometryCurve.prepareContourDocument64

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`prepareContourDocument64`, `admitContourDocument64`, `admitContourEventsResult64`, `admitContourBrackets64`, `refuseGeometry`, `readGeometryFailureReason`, `clone`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `prepareContourDocument64` (src/geometry/curve/AutoMovieGeometryCurve.ts:521) is decided by its arguments and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`prepareContourDocument64`, `admitContourDocument64`, `admitContourEventsResult64`, `admitContourBrackets64`) was read in full. Method: validates positive chord tolerance, strictly increasing section coordinates, event brackets, and adjacent interval slabs (`admitContourDocument64.ts`), dropping empty event slices only for admitted events and throwing `Error` on any violation including `NaN`. Holds no constants above 3 and no tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

src/geometry/curve/AutoMovieGeometryCurve.test.ts, 'verifies public curve cell triangulation, phase charts, Bernstein/Gregory evaluation, cubic roots and contour admission across scales', calls `prepareContourDocument64` through the public namespace across scales `1e-2`, `1`, `1e2` and verifies thrown refusal on `NaN` chord tolerance.

- satisfied: true

# src/geometry/curve/AutoMovieGeometryCurve.ts#AutoMovieGeometryCurve.realizeContourLoft64

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`realizeContourLoft64`, `admitContourDocument64`, `tessellateContourLoft64`, `generateContourLoft64`, `refuseGeometry`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`realizeContourLoft64`, `admitContourDocument64`, `tessellateContourLoft64`) was read in full. Method: structured `IAutoMovieResult` wrapper over `tessellateContourLoft64` (`@reference` Fuchs, Kedem & Uselton 1977; `0.001` SI mm-to-m conversion, `depth <= 30`) retaining partial valid meshes alongside explicit per-group findings, or returning `value: null` on global admission failure.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/geometry/curve/AutoMovieGeometryCurve.test.ts across scales `0.1`, `1`, `10` plus `NaN` chord tolerance refusal.

- satisfied: true

# src/geometry/curve/AutoMovieGeometryCurve.ts#AutoMovieGeometryCurve.refineContourInteractions64

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`refineContourInteractions64`, `AutoMovieGeometryMath.decomposeFiniteBinary64`, `AutoMovieGeometryBernsteinSubdivision64.split`, `AutoMovieGeometryContourLoftCurves64.{controls,partition}`, `hypotBinary64`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`refineContourInteractions64`, `AutoMovieGeometryMath.decomposeFiniteBinary64`) was read in full. Method: dominant-plane projection with exact BigInt dyadic (`2^1074` scaled) chord intersection tests, splitting contacted curved Bernstein restrictions (`0.5` midpoint, `depth <= 30`) while preserving finite linear contacts as explicit diagnostics.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/geometry/curve/AutoMovieGeometryCurve.test.ts across scales `0.1`, `1`, `10`.

- satisfied: true

# src/geometry/curve/AutoMovieGeometryCurve.ts#AutoMovieGeometryCurve.rootsCubicBernstein64

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`rootsCubicBernstein64`, `evaluateBernsteinScalar`, `quadraticRoots`, `bracketedBisection`, `roundingBound`, `powBinary64` and its `binary64Operations` helpers) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `rootsCubicBernstein64` (src/geometry/curve/AutoMovieGeometryCurve.ts:569) is decided by its arguments and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`rootsCubicBernstein64`, `evaluateBernsteinScalar`, `quadraticRoots`, `bracketedBisection`, `roundingBound`, `powBinary64`) was read in full. Method: Rolle's theorem cubic root isolation on `[0, 1]` using exact quadratic derivative roots (`quadraticRoots`), Higham 15-operation de Casteljau rounding tolerance (`roundingBound(15, ...q)`, Higham *Accuracy and Stability of Numerical Algorithms* ch. 3), and `bracketedBisection` to `(hi - lo) * 2^-57.5` (`rootsCubicBernstein64.ts`). Numeral `6` is the power-basis cubic derivative conversion coefficient (`3 * 2`). Identically zero coefficients return `[]`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

src/geometry/curve/AutoMovieGeometryCurve.test.ts, 'verifies public curve cell triangulation, phase charts, Bernstein/Gregory evaluation, cubic roots and contour admission across scales', calls `rootsCubicBernstein64` through the public namespace across scales `1e-2`, `1`, `1e2` and verifies `[]` for the identically zero polynomial.

- satisfied: true

# src/geometry/curve/AutoMovieGeometryCurve.ts#AutoMovieGeometryCurve.sampleContourRing64

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`sampleContourRing64`, `AutoMovieGeometryContourLoftCurves64.{tessellate,hasArea}`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`sampleContourRing64`, `AutoMovieGeometryContourLoftCurves64.{tessellate,hasArea}`) was read in full. Method: tessellates a closed cubic contour (`depth <= 30`, `0.5` splits, `assertCurve64`) and checks non-collapsed 2D area (`hasArea`), containing any admission/rank failure locally in `unsupported` while keeping the first endpoint when available.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/geometry/curve/AutoMovieGeometryCurve.test.ts across scales `0.1`, `1`, `10` plus open-contour local `unsupported` quarantine.

- satisfied: true

# src/geometry/curve/AutoMovieGeometryCurve.ts#AutoMovieGeometryCurve.splitContourLeaf64

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`splitContourLeaf64`, `AutoMovieGeometryBernsteinSubdivision64.split`, `AutoMovieGeometryContourLoftCurves64.{controls,partition}`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`splitContourLeaf64`, `AutoMovieGeometryBernsteinSubdivision64.split`, `AutoMovieGeometryContourLoftCurves64.partition`) was read in full. Method: splits a retained Bernstein leaf at strict interior phase via de Casteljau subdivision and repartitions both children under `toleranceMm` (`depth <= 30`), throwing on out-of-interval/`NaN` phase or unrepresentable local parameter.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/geometry/curve/AutoMovieGeometryCurve.test.ts across scales `0.1`, `1`, `10` plus `NaN` phase refusal.

- satisfied: true

# src/geometry/curve/AutoMovieGeometryCurve.ts#AutoMovieGeometryCurve.tessellateContourLoft64

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`tessellateContourLoft64`, `generateContourLoft64`, `computeContourNormals64`, `scale64`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`tessellateContourLoft64`, `generateContourLoft64`, `computeContourNormals64`) was read in full. Method: materializes `generateContourLoft64` (`@reference` Fuchs, Kedem & Uselton 1977; `depth <= 30`) into an indexed metre mesh (`0.001` SI mm-to-m conversion) with face-area normals (`computeContourNormals64`) and phase-tagged construction loops.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/geometry/curve/AutoMovieGeometryCurve.test.ts across scales `0.1`, `1`, `10` and `assertContourLoftBoundaryCore`/`Admission`/`Completion`.

- satisfied: true

# src/geometry/curve/AutoMovieGeometryCurve.ts#AutoMovieGeometryCurve.tessellateContourPath64

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`tessellateContourPath64`, `binary64SumProductsSign`, `AutoMovieGeometryMath.overflowsBinary64`, `hypotBinary64`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`tessellateContourPath64`, `binary64SumProductsSign`, `hypotBinary64`) was read in full. Method: verifies positive XZ winding via exact `binary64SumProductsSign`, emits strip faces in authored `P`/`Q` step order in metres (`0.001` SI scale) with `500_000` (`0.5 * 10^6`) mm^2 face-area conversion and overflow/non-finite/`NaN` refusal.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/geometry/curve/AutoMovieGeometryCurve.test.ts across scales `0.1`, `1`, `10` plus `NaN` objective-area refusal.

- satisfied: true

# src/geometry/curve/AutoMovieGeometryCurve.ts#AutoMovieGeometryCurve.tessellateContourStrip64

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`tessellateContourStrip64`, `AutoMovieGeometryContourLoftCurves64.{hasArea,exterior}`, `createBinaryMinHeap`, `hypotBinary64`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`tessellateContourStrip64`, `AutoMovieGeometryContourLoftCurves64.{hasArea,exterior}`, `createBinaryMinHeap`) was read in full. Method: minimum-area cyclic strip dynamic programming (`@reference` Fuchs, Kedem & Uselton 1977; `4`-state seam-coverage bitmask, `64`-sample exterior seam choice) with conflict-branching min-heap search; throws when either walk fails `hasArea`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/geometry/curve/AutoMovieGeometryCurve.test.ts across scales `0.1`, `1`, `10` plus degenerate 2-point walk refusal.

- satisfied: true

# src/geometry/curve/AutoMovieGeometryCurve.ts#AutoMovieGeometryCurve.tessellateParametricAtlas64

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`tessellateParametricAtlas64`, `settleAtlasSteps64`, `canonicalPhase64`, `compareCanonicalPhase64`, `canonicalLocal64`, `hypotBinary64`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`tessellateParametricAtlas64`, `settleAtlasSteps64`, `canonicalPhase64`) was read in full. Method: shared-boundary parametric patch tessellation over `4` directed edges in metres (`0.001` SI scale) with exact dyadic boundary phase scheduling and `settleAtlasSteps64` lattice sizing (`[1, 128]`), throwing on invalid domain/budget/edge definitions and omitting failing/conflicting patches locally.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/geometry/curve/AutoMovieGeometryCurve.test.ts across scales `0.1`, `1`, `10` plus out-of-domain vertex budget refusal.

- satisfied: true

# src/geometry/curve/AutoMovieGeometryCurve.ts#AutoMovieGeometryCurve.triangulateParameterCell64

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`triangulateParameterCell64`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `triangulateParameterCell64` (src/geometry/curve/AutoMovieGeometryCurve.ts:723) is decided by its arguments and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`triangulateParameterCell64`) was read in full. Method: monotone bottom/top chain zipper triangulation of a `4`-sided counterclockwise parameter rectangle followed by exterior left/right hanging-node edge splitting (`triangulateParameterCell64.ts`), requiring at least `4` corners, positive finite rectangle spans `u0 < u1` and `v0 < v1`, and monotone sides, throwing `Error` otherwise. There is no tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

src/geometry/curve/AutoMovieGeometryCurve.test.ts, 'verifies public curve cell triangulation, phase charts, Bernstein/Gregory evaluation, cubic roots and contour admission across scales', calls `triangulateParameterCell64` through the public namespace across scales `1e-2`, `1`, `1e2` with hanging side vertices and verifies thrown refusal on `NaN` perimeter coordinates.

- satisfied: true
