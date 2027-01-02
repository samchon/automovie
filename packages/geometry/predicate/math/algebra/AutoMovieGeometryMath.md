# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.kaiserBesselI0

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`kaiserBesselI0` forwards x to `src/internal/special-functions/bessel.ts#kaiserBesselI0`, summing the modified Bessel I0 power series until terms fall below `1e-21` of the sum. It owns shared Kaiser-window Bessel evaluation in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: One scalar value is requested; series terms are summed until the `1e-21` relative cutoff.
- Shape construction: Inapplicable; no shape is constructed.
- Spatial queries: Inapplicable; no spatial search is used.
- Coupling: Series terms are coupled recursively by the factorial ratio until the cutoff; large magnitudes may overflow to Infinity as documented.
- Numerical decisions: Binary64 series arithmetic in `internal/special-functions/bessel.ts`.
- Approximation: The series cutoff `1e-21` of the sum is explicit; no other fit is used.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless; no cache or retained state.
- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.addQuadraticProduct

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`addQuadraticProduct` accumulates one product into the interleaved twofold accumulator `(high, low)` at `2*index` per Ogita-Rump-Oishi. It owns compensated quadratic product accumulation in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: One product is added into the supplied high/low accumulator slots; constant work.
- Shape construction: Inapplicable; no shape is constructed.
- Spatial queries: Inapplicable; no spatial search is used.
- Coupling: High and low parts at `2*index`/`2*index+1` are coupled by the compensated-product update; storage ownership stays with the caller.
- Numerical decisions: Binary64 error-free product accumulation in `src/internal/quadratic-program/addCompensatedProduct.ts`.
- Approximation: None beyond the exact compensated accumulation identity before binary64 rounding.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless; writes only caller-provided accumulator storage, no hidden cache.
- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.addPositiveModulo

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`addPositiveModulo` forwards value, offset and period to `src/internal/scalar-arithmetic/scalarArithmetic.ts#addPositiveModulo`, adding an offset on a positive cyclic domain while preserving ordinary phases. It owns shared cyclic phase arithmetic in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: One wrapped sum is requested; constant arithmetic.
- Shape construction: Inapplicable; no shape is constructed.
- Spatial queries: Inapplicable; no spatial search is used.
- Coupling: Value/offset normalization and period stay coupled so zero or whole-period offsets leave an ordinary phase unchanged.
- Numerical decisions: Binary64 remainders in `scalarArithmetic`.
- Approximation: No approximation; exact cyclic modulo in binary64.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless; no cache.
- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.adjacentFloat64

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`adjacentFloat64` forwards a finite value and direction flag to `src/internal/binary64/binary64Operations/adjacentFloat64.ts`, returning the next representable binary64 toward positive or negative infinity. It owns shared ulp-step widening in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: One adjacent representable value is requested; constant bit-level operation.
- Shape construction: Inapplicable; no shape is constructed.
- Spatial queries: Inapplicable; no spatial search is used.
- Coupling: Direction flag and finite value determine the exact neighbor.
- Numerical decisions: Exact IEEE 754 representation step in `adjacentFloat64.ts`.
- Approximation: No approximation; exact one-ulp outward step.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless; no cache.
- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.admitQuadraticProgram

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`admitQuadraticProgram` validates explicit diagonal-program admission rules without building the sparse matrix, matching the subset-solver admission contract in `src/math/algebra/AutoMovieGeometryMath.ts` and `src/internal/quadratic-program/*`. It owns shared quadratic-program admission in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: Only admission success/findings are requested; structural and numeric field checks over the declared program.
- Shape construction: Inapplicable; no geometry or sparse matrix is built by admission.
- Spatial queries: Inapplicable; no spatial search is used.
- Coupling: Coefficients, bounds, duplicate/sparse indices and positivity/range rules are coupled into refusal findings rather than partial acceptance.
- Numerical decisions: Finite/range admission checks in the quadratic-program admission helpers.
- Approximation: Admission is an exact validation of the stated representation contract; invalid inputs refuse.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless; no cache or retained state.
- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.assembleQuadraticProgram

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`assembleQuadraticProgram` forwards a sparse-row quadratic program to `src/internal/quadratic-program/quadraticProgram.ts#assembleQuadraticProgram`, admitting via explicit rules and laying constraints into compressed sparse columns. It owns shared quadratic-program assembly in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: One assembled CSC program is requested; one structural layout pass over declared rows/entries.
- Shape construction: Inapplicable; only sparse matrix layout construction.
- Spatial queries: Inapplicable; no spatial search is used.
- Coupling: Admitted row/constraint entries are coupled into column starts/indices/values; inadmissible programs throw.
- Numerical decisions: Admission rules from `admitQuadraticProgram` plus exact scalar copies in `quadraticProgram.ts`.
- Approximation: No approximation; assembly preserves declared coefficients exactly.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless; fresh assembled program per call, no cache.
- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.bracketedBisection

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`bracketedBisection` forwards predicate, bracket, tolerance and endpoint flag to `src/internal/numeric-search/bracketedSearch.ts#bracketedBisection`, locating the boundary of a yes/no condition by bisection. It owns shared bracketed boundary search in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: One boundary argument is requested; each step probes the bracket midpoint and halves the interval.
- Shape construction: Inapplicable; no shape is constructed.
- Spatial queries: Inapplicable; one-dimensional bracket search.
- Coupling: Predicate outcomes at ends/midpoint couple to the retained half; tolerance and endpoint parameters bound termination.
- Numerical decisions: Binary64 midpoint/interval updates in `bracketedSearch`.
- Approximation: Returns the bracket boundary within `tolerance`; no extrapolation beyond the bracket.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless; local bracket state only, no cache.
- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.bracketedCrossing

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`bracketedCrossing` forwards props to `src/internal/numeric-search/bracketedSearch.ts#bracketedCrossing`, narrowing a continuous crossing while preserving which bracket end is past the threshold. It owns shared bracketed crossing search in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: A low/high bracket is requested; each step reads `f` and updates the bracket toward the threshold.
- Shape construction: Inapplicable; no shape is constructed.
- Spatial queries: Inapplicable; one-dimensional bracket search.
- Coupling: `f` readings, `past` predicate, known endpoint readings and tolerance are coupled to preserve orientation.
- Numerical decisions: Binary64 crossing search with `tolerance` width bound in `bracketedSearch`.
- Approximation: Stops when width fits tolerance; known readings avoid duplicate probes.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless; no cache across calls.
- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.checkedCrossing

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`checkedCrossing` forwards props to `src/internal/numeric-search/bracketedSearch/searchBracketedCrossing.ts#searchBracketedCrossing`, running the crossing search with an error-capable reading and preserving findings in probe order. It owns shared checked crossing search in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: Crossing bracket or error findings are requested; probes stop at the first refused reading.
- Shape construction: Inapplicable; no shape is constructed.
- Spatial queries: Inapplicable; one-dimensional bracket search.
- Coupling: Checked `f` results, `past` predicate and bracket updates are coupled; findings preserve order and stop at the first refusal.
- Numerical decisions: Same binary64 bracket/tolerance arithmetic as `bracketedCrossing`.
- Approximation: Same tolerance-bounded bracket; refused probes return findings instead of an unproved result.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless; no cache.
- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.bracketedMinimum

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`bracketedMinimum` forwards `f`, interval, tolerance and iteration limit to `src/internal/numeric-search/bracketedSearch.ts#bracketedMinimum`, applying Brent's chapter-5 minimization. It owns shared bracketed scalar minimization in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: The minimizing argument is requested; each step fits a parabola through three best points and evaluates `f` at the candidate.
- Shape construction: Inapplicable; no shape is constructed.
- Spatial queries: Inapplicable; one-dimensional interval minimization.
- Coupling: Parabola fit, step constraints and tolerance/iteration termination are coupled as Brent's method requires.
- Numerical decisions: Binary64 parabola/interval arithmetic in `bracketedSearch`.
- Approximation: Iterative minimization within tolerance/iteration bounds; returns the best estimate rather than claiming an interval certificate.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless; local bracket state only, no cache.
- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.bracketedRoot

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`bracketedRoot` forwards `f`, bracket, tolerance and iteration limit to `src/internal/numeric-search/bracketedSearch.ts#bracketedRoot`, applying Illinois false-position root search. It owns shared scalar root finding in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: One root estimate or refusal is requested; each iteration reads `f` and scales the stalled endpoint value.
- Shape construction: Inapplicable; no shape is constructed.
- Spatial queries: Inapplicable; one-dimensional bracket search.
- Coupling: Bracket values, Illinois halving and tolerance/iteration bounds are coupled; non-bracketing input refuses.
- Numerical decisions: Binary64 regula-falsi arithmetic in `bracketedSearch`.
- Approximation: Iterative root within tolerance/iteration limit; returns the last estimate under documented semantics.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless; no cache.
- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.bracketedRootSearch

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`bracketedRootSearch` forwards a possibly-null function, bracket, tolerance and iteration limit to `src/internal/numeric-search/bracketedSearch.ts#bracketedRootSearch`, returning a structured root search result. It owns checked scalar root search in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: A root or structured refusal (`bracket`, `evaluation`, `limit`) is requested; valid readings follow `bracketedRoot` steps and null stops at the unreadable argument.
- Shape construction: Inapplicable; no shape is constructed.
- Spatial queries: Inapplicable; one-dimensional bracket search.
- Coupling: Null readings, bracket signs, Illinois updates and tolerance/iteration limits are coupled into ordered findings/bracket state.
- Numerical decisions: Binary64 arithmetic shared with `bracketedRoot` in `bracketedSearch`.
- Approximation: Same tolerance/iteration-bounded root estimate; refusals report unresolved evaluations/brackets explicitly.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless; no cache.
- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.clampUnitInterval

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`clampUnitInterval` forwards a scalar to `src/internal/scalar-arithmetic/scalarArithmetic.ts#clampUnitInterval`, clamping to `[0,1]` while preserving NaN. It owns shared unit-interval clamping in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: One clamped scalar is requested; two comparisons.
- Shape construction: Inapplicable; no shape is constructed.
- Spatial queries: Inapplicable; no spatial search is used.
- Coupling: Unit bounds couple value selection while NaN passes through rather than becoming an endpoint.
- Numerical decisions: Binary64 comparison/clamp in `scalarArithmetic`.
- Approximation: Exact clamping; no approximation.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless; no cache.
- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.prepareClosestPointOnSegmentXZ

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`prepareClosestPointOnSegmentXZ` forwards start/end to `src/internal/segment-geometry/segmentDistanceOperations.ts#prepareClosestPointOnSegmentXZ`, returning a horizontal closest-point reader with zero Y. It owns reusable planar segment projection in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: A reusable closest-point reader is requested; endpoints snapshot once and each query projects one point.
- Shape construction: Inapplicable; no shape is constructed.
- Spatial queries: Direct point-to-segment projection with coincident endpoints kept as a point; no spatial index needed.
- Coupling: Endpoint snapshot/direction and clamped projection parameter are coupled; returned Y is zero.
- Numerical decisions: Binary64 projection arithmetic with the segment helper's precision/failure contract.
- Approximation: Exact closest point on the closed segment in binary64.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
The reader snapshots endpoints once for reuse across queries; no global cache.
- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.closestPointsBetweenSegments

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`closestPointsBetweenSegments` forwards four endpoints to `src/internal/segment-geometry/segmentDistanceOperations.ts#closestPointsBetweenSegments`, returning owned closest witness points in one metre frame. It owns shared segment-pair witness computation in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: Both closest witness points are requested; solves the bounded segment-pair parameter system with degeneracy handling.
- Shape construction: Inapplicable; no shape is constructed.
- Spatial queries: Direct segment-pair closest-point calculation without spatial pruning.
- Coupling: Four endpoint inputs couple into clamped segment parameters and witness points; inputs are unchanged and results own their points.
- Numerical decisions: Binary64 parameter solve with the shared segment-distance precision/failure contract.
- Approximation: Exact closest pair on bounded segments within the declared binary64 precision.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless; results own fresh points, no cache.
- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.cofactorJacobian

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`cofactorJacobian` forwards a 3x3 deformation Jacobian to `src/internal/matrix/matrixDifferentials.ts#cofactorJacobian`, returning `det(J) * inverse(J)^T` in row-major order. It owns shared cofactor evaluation in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: One cofactor matrix is requested; determinant and inverse-transpose minors computed per entry.
- Shape construction: Inapplicable; matrix algebra only, no shape constructed.
- Spatial queries: Inapplicable; no spatial search is used.
- Coupling: Cofactors share determinant/minors of the same Jacobian for area transport.
- Numerical decisions: Binary64 determinant/minor arithmetic in `matrixDifferentials.ts`; admits finite orientation-preserving Jacobian.
- Approximation: No approximation beyond binary64 rounding.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless; no cache.
- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.prepareConvexHull2D

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`prepareConvexHull2D` calls `src/internal/convex-hull/hullQueries/prepareConvexHull2D.ts#prepareConvexHull2D`, returning the reusable horizontal XZ hull/point-query coordinate selector. It owns shared convex-hull query preparation in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: A reusable 2D hull preparation over XZ is requested; only x/z are used and y is ignored as documented.
- Shape construction: The returned builder prepares a convex hull in the XZ plane; no 3D faces or volumes are built.
- Spatial queries: Hull builders/queries use orientation pruning for point-in-hull/distance; preparation itself does not scan points.
- Coupling: Coordinate projection (x,z) and hull orientation are coupled for containment tests.
- Numerical decisions: Binary64 orientation/hull arithmetic in `hullQueries`.
- Approximation: No approximation; planar hull construction uses the XZ projection.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
The prepared builder/selector is explicitly reusable across point sets/queries; no global cache is created.
- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.createQuadraticConicProgram

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`createQuadraticConicProgram` forwards an admitted interval CSC program to `src/internal/quadratic-program/quadraticProgram.ts#createQuadraticConicProgram`, expanding it into zero/nonnegative cone form with original-row dual mapping. It owns shared conic-program expansion in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: One conic program with mapping is requested; constraint rows are expanded and classified once.
- Shape construction: Inapplicable; only sparse conic matrix construction.
- Spatial queries: Inapplicable; no spatial search is used.
- Coupling: Zero-cone equalities and nonnegative finite bounds are coupled with original-row signed dual reconstruction (`lower` negates row/right side).
- Numerical decisions: Binary64 coefficients/sign changes in `quadraticProgram.ts`.
- Approximation: Exact algebraic conversion to conic standard form; no approximation.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless; returns a fresh expanded program/mapping, no cache.
- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.createQuadraticConstraintBasis

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`createQuadraticConstraintBasis` forwards constraint data to `src/internal/quadratic-program/quadraticProgram.ts#createQuadraticConstraintBasis`, factoring a working transpose by column-pivoted Householder QR and finding structural constraints without forming `A_A'`. It owns shared working-set basis preparation in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: One working-set basis/factorization is requested; QR pivoting and structural identity checks process active rows/columns.
- Shape construction: Inapplicable; linear algebra basis construction, no geometric shape.
- Spatial queries: Inapplicable; no spatial search is used.
- Coupling: Structural `a_x_j=0` identities constrain variables independent of magnitude/sign and couple with QR column/rank info.
- Numerical decisions: Binary64 Householder QR in `quadraticProgram` with LAPACK DGEQP3 pivot conventions.
- Approximation: No approximation beyond binary64 QR arithmetic; rank decisions follow the implemented pivot tolerance.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless per call; returned basis/factors are fresh and reusable by the caller within its solve, no global cache.
- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.createQuadraticFactor

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`createQuadraticFactor` forwards quadratic data to `src/internal/quadratic-program/quadraticProgram.ts#createQuadraticFactor`, producing sparse LDL-transpose factors of the quasidefinite KKT matrix. It owns shared KKT factor creation in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: Sparse KKT factors are requested; symbolic elimination/order and numeric diagonal factors are built once.
- Shape construction: Inapplicable; sparse factorization only.
- Spatial queries: Inapplicable; no spatial search is used.
- Coupling: KKT P/constraint H values (zero equality, s/z inequalities) couple into sparse LDL factors; only diagonal values change between solves.
- Numerical decisions: Binary64 LDL-transpose/QDLDL factorization in `quadraticProgram` with Clarabel port constants.
- Approximation: Finite refinement is not a convergence proof; residual/objective-gap checks remain the interior-point owner's responsibility as documented.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
The returned factor owns symbolic ordering/elimination and numeric factors reusable within a solve; repeated creation is avoided by `prepareQuadraticFactor`. No global cache.
- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.prepareQuadraticFactor

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`prepareQuadraticFactor` forwards KKT pattern data to `src/internal/quadratic-program/prepareKktFactor.ts#prepareKktFactor`, returning a binder that refactors numeric values on the fixed pattern. It owns shared KKT factor preparation in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: One prepared binder is requested; pattern ordering/slots are fixed once and numeric updates change only values.
- Shape construction: Inapplicable; sparse pattern preparation, no geometric shape.
- Spatial queries: Inapplicable; no spatial search is used.
- Coupling: Column starts, row slots and Hessian edge slots are coupled with later numeric bindings; dimension/slot changes throw `RangeError`.
- Numerical decisions: Binary64 values with zero/nonzero transitions in prepared slots; symbolic structure from `prepareKktFactor`.
- Approximation: Pattern-preserving bindings are exact; numeric refinement remains qualified as in `createQuadraticFactor`.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
The returned binder owns prepared ordering/slots and reuses them across numeric refactorizations without rebuilding symbols; no global cache.
- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.createQuadraticMemory

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`createQuadraticMemory` forwards a byte request to `src/internal/quadratic-program/quadraticProgram.ts#createQuadraticMemory`, creating zero-initialized fresh workspace storage at byte address zero. It owns shared quadratic solver workspace creation in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: One zero-initialized workspace of aligned float64 storage is requested; byte request is checked positive <= 2^32-1 and rounded for alignment.
- Shape construction: Inapplicable; workspace storage only.
- Spatial queries: Inapplicable; no spatial search is used.
- Coupling: Byte count couples to alignment/allocation; each call starts fresh at address zero so no prior solve state survives.
- Numerical decisions: Exact byte bounds/allocation arithmetic in `quadraticProgram`.
- Approximation: No approximation; exact workspace sizing/zeroing.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Each call returns fresh zeroed storage; no factor, iterate or value survives across calls, and no hidden cache exists.
- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.createMeshEdgeKey

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`createMeshEdgeKey` forwards vertex count to `src/internal/mesh-topology/physicalMeshPartition.ts#createMeshEdgeKey`, returning a fixed injective key function for ordered endpoint pairs. It owns shared mesh edge-key encoding in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: One key function is requested; selects base-`vertexCount` numeric encoding or delimited integer pair by safe-integer range.
- Shape construction: Inapplicable; identity key encoding only.
- Spatial queries: Inapplicable; map-key construction.
- Coupling: Endpoint order and population determine encoding; representation stays fixed for the returned function.
- Numerical decisions: Exact safe-integer check; base encoding exact when population squared fits safe integers, else delimited pair preserves low bits.
- Approximation: No approximation; injective encoding guaranteed by the chosen exact representation.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
The returned key function owns its fixed representation/population for reuse; no global cache.
- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.createMeshPhysicalPartitionMatcher

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`createMeshPhysicalPartitionMatcher` forwards mesh data to `src/internal/mesh-topology/physicalMeshPartition.ts#createMeshPhysicalPartitionMatcher`, capturing connectivity/physical-source partition for topology admission reuse. It owns shared physical partition matching in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: One prepared matcher is requested; aliases/positions and connectivity are captured once.
- Shape construction: Inapplicable; connectivity/physical ID matching only.
- Spatial queries: Inapplicable; vertex equivalence/partition structure rather than spatial indexing.
- Coupling: Source aliases remain coupled to current-grid agreement while unaliased vertices re-weld by position on every check as documented.
- Numerical decisions: Weld/position comparisons in `physicalMeshPartition`.
- Approximation: Matching is conservative under the documented weld/alias rules; no fabricated matches.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
The returned matcher owns captured connectivity/physical partition data and reuses it; no global cache.
- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.prepareCubicHermiteValue

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`prepareCubicHermiteValue` forwards scalar cubic Hermite segment data to `src/internal/interpolation/interpolation.ts#prepareCubicHermiteValue`, returning the segment `u` evaluator for glTF cubic Hermite interpolation. It owns shared Hermite segment preparation in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: One reusable `u` evaluator is requested; segment values/tangents snapshot once.
- Shape construction: Inapplicable; scalar interpolation preparation.
- Spatial queries: Inapplicable; one-dimensional parameter evaluation.
- Coupling: Left value/outTangent, right value/inTangent and segment duration couple through the cubic Hermite basis.
- Numerical decisions: Binary64 Hermite basis evaluation in `interpolation.ts`.
- Approximation: Exact cubic Hermite interpolation of supplied data in binary64.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
The returned evaluator owns its snapshot for reuse across `u` calls; no global cache.
- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.decomposeSingularMatrix

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`decomposeSingularMatrix` forwards rows and budget to `src/internal/dense-linear-algebra/matrixReduction.ts#decomposeSingularMatrix`, applying cyclic one-sided Jacobi column rotations without forming `A^T A`. It owns shared singular-value decomposition in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: One singular decomposition within budget is requested; Jacobi column pairs iterate until convergence/budget with maximum-entry scaling.
- Shape construction: Inapplicable; dense matrix decomposition only.
- Spatial queries: Inapplicable; no spatial search is used.
- Coupling: Columns and accumulated `V` are coupled by Jacobi rotations; null-space/rank decisions derive from scaled singular values per the helper contract.
- Numerical decisions: Binary64 Jacobi arithmetic with scaling in `matrixReduction/decomposeSingularMatrix.ts`.
- Approximation: Iterative Jacobi SVD; budget/convergence findings follow the matrix-reduction contract rather than being hidden.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless per call; caller-provided budget bounds work; no global cache.
- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.determinantMatrix3

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`determinantMatrix3` forwards a finite row-major 3x3 matrix to `src/internal/matrix/matrixDifferentials.ts#determinantMatrix3`, preserving the exact sign while approximating magnitude. It owns shared 3x3 determinant evaluation in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: Only the determinant is requested; fixed cofactor expansion.
- Shape construction: Inapplicable; no shape is constructed.
- Spatial queries: Inapplicable; no spatial search is used.
- Coupling: Determinant terms couple all nine entries; zero result means exact zero as documented.
- Numerical decisions: Binary64 determinant with exact-sign preservation in `matrixDifferentials.ts`.
- Approximation: Sign is exact; magnitude is approximate binary64 as explicitly documented.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless; no cache.
- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.equilibrateQuadraticProgram

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`equilibrateQuadraticProgram` forwards a conic program to `src/internal/quadratic-program/equilibrateQuadraticCoefficients.ts#equilibrateQuadraticCoefficients`, applying ten bounded Ruiz diagonal equilibration passes and returning a copy. It owns shared conic equilibration in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: One equilibrated copy is requested; ten bounded Ruiz passes update diagonal scaling.
- Shape construction: Inapplicable; only scaled matrix coefficients.
- Spatial queries: Inapplicable; no spatial search is used.
- Coupling: Diagonal scales, `x = D_xhat`, `z = E_zhat/c` mapping and coefficients are coupled; original program is unchanged.
- Numerical decisions: Binary64 Ruiz scaling in `equilibrateQuadraticCoefficients.ts`.
- Approximation: Bounded ten-pass equilibration is deterministic; no unbounded convergence claim.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless; returns fresh equilibrated copy, no cache.
- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.prepareFitRigidMeshTransform

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`prepareFitRigidMeshTransform` forwards a reference mesh and target vertices to `src/internal/rigid-transforms/rigidMotionGeometry.ts#prepareFitRigidMeshTransform`, returning a reusable proper-rotation/translation fit reader. It owns shared rigid mesh fitting in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: A reusable fit reader is requested; reference vertices snapshot/center once and each query fits a target set.
- Shape construction: Inapplicable; rigid transform estimation, no mesh constructed.
- Spatial queries: Inapplicable; no spatial search is used.
- Coupling: Reference/target correspondences couple centroids and covariance to proper rotation and translation.
- Numerical decisions: Binary64 rigid-fit computation in `rigidMotionGeometry.prepareFitRigidMeshTransform`.
- Approximation: Minimizes the declared rigid-mesh objective; singular/failing cases follow the helper contract.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
The reader owns its reference snapshot and reuses it across target fits; no global cache.
- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.interpolateTrianglePoint

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`interpolateTrianglePoint` forwards triangle points and barycentric weights to `src/internal/interpolation/interpolation.ts#interpolateTrianglePoint`, returning a represented triangle seat. It owns shared barycentric triangle interpolation in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: One interpolated point seat is requested; three weighted vertex contributions summed.
- Shape construction: Inapplicable; evaluates an existing triangle seat.
- Spatial queries: Inapplicable; no spatial search is used.
- Coupling: Barycentric coefficients, sum enclosure and vertex contributions are coupled; negative/wrong-sized inputs refuse.
- Numerical decisions: Binary64 outward sum enclosure of the coefficient sum must contain one in `interpolation.ts`.
- Approximation: Represents rounded producer coefficients with the enclosed sum; refuses unresolved sums.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless; fresh result per call, no cache.
- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.linearColorToSrgbHex

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`linearColorToSrgbHex` forwards a linear RGB color to `src/internal/color-transfer/srgbColor.ts#linearColorToSrgbHex`, encoding it as a six-digit sRGB hex label. It owns shared linear-to-sRGB label encoding in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: One six-digit hex string is requested; channel clamping, linear-to-sRGB transfer and 8-bit quantization.
- Shape construction: Inapplicable; color label only.
- Spatial queries: Inapplicable; no spatial search is used.
- Coupling: Three linear channels couple through the transfer function and quantization; out-of-gamut finite values clamp to display gamut as documented.
- Numerical decisions: Binary64 transfer/quantization in `srgbColor.ts`.
- Approximation: Quantized 8-bit display label intentionally approximates continuous color; clamps documented.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless; no cache.
- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.measureQuadraticState

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`measureQuadraticState` forwards data and state to `src/internal/quadratic-program/quadraticProgram.ts#measureQuadraticState`, measuring homogeneous residuals and original-coordinate termination quantities. It owns shared QP state measurement in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: Residual and termination quantities are requested; matrix/vector products over active rows/columns.
- Shape construction: Inapplicable; numerical measurement only.
- Spatial queries: Inapplicable; no spatial search is used.
- Coupling: Primal/dual state, data coefficients and scaling factors couple into residuals `rx`, `rz`, costs and infeasibility measures.
- Numerical decisions: Binary64 residual arithmetic with objective scaling/tau handling in `quadraticProgram.ts`.
- Approximation: Residuals/termination values are exact binary64 measurements; no convergence proof is implied.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless; fresh measurement per call, no cache.
- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.midpoint

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`midpoint` forwards two coordinates to `src/internal/scalar-arithmetic/scalarArithmetic.ts#midpoint`, returning their binary64 midpoint with overflow-safe halving. It owns shared midpoint arithmetic in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: One midpoint scalar is requested; constant arithmetic.
- Shape construction: Inapplicable; no shape constructed.
- Spatial queries: Inapplicable; no spatial search used.
- Coupling: Sum and halving branch are coupled to avoid overflow when the direct sum is unrepresentable.
- Numerical decisions: Binary64 `(a+b)/2` or halved-operand fallback in `scalarArithmetic`.
- Approximation: Exact midpoint under binary64 rounding; no approximation beyond rounding.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless; no cache.
- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.minimizeSimplexQuadratic

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`minimizeSimplexQuadratic` forwards width, atoms, tolerance, budget and optional work charge to `src/internal/optimization/minimizeSimplexQuadratic.ts#minimizeSimplexQuadratic`, applying pairwise Frank-Wolfe with exact quadratic line search and complete pricing. It owns shared simplex quadratic minimization in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: The caller requests a simplex minimizer with budget/work charging; pricing scans atom pairs/atoms per iteration.
- Shape construction: Inapplicable; scalar/simplex optimization, no geometric shape.
- Spatial queries: Inapplicable; pairwise atom selection, no spatial index.
- Coupling: Objective width/atoms, simplex mass, pairwise transfer and exact line search are coupled; work observer/charge can stop before work.
- Numerical decisions: Binary64 pairwise Frank-Wolfe with exact-arithmetic pricing gap; budget/tolerance stopping.
- Approximation: Objective-gap pricing bounds convex objective error, not parameter error; computed gaps are not interval certificates for sub-ulp targets (documented), and work charges report progress/refusals.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless per call; the optional work observer is called per charge and not retained; no global cache.
- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.mixSeed

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`mixSeed` forwards seed and salt to `src/internal/numeric-seeds/seedMixing.ts#mixSeed`, folding a safe-integer seed into a domain-separated 32-bit state using both 32-bit words. It owns shared deterministic seed mixing in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: One 32-bit mixed state is requested; constant integer bit operations on both words.
- Shape construction: Inapplicable; no shape constructed.
- Spatial queries: Inapplicable; no spatial search used.
- Coupling: Seed low/high words and salt are coupled to keep values separated by 2^32 distinct.
- Numerical decisions: Deterministic 32-bit arithmetic in `seedMixing.ts`, pure across runtimes.
- Approximation: No approximation; exact bit-level mapping.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless and pure; no cache.
- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.orderQuadraticMatrix

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`orderQuadraticMatrix` forwards data to `src/internal/quadratic-program/orderKktPattern.ts#orderKktPattern`, computing deterministic minimum-degree elimination ordering of the sparse symmetric KKT graph. It owns shared KKT ordering in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: One elimination ordering/fill record is requested; min-degree heap scans graph vertices/neighbors.
- Shape construction: Inapplicable; sparse graph ordering only.
- Spatial queries: Inapplicable; graph degree ordering, not spatial search.
- Coupling: Degree, original ordinal tie-break, fill-edge creation and vertex elimination are coupled by the indexed heap.
- Numerical decisions: Exact integer degree/ordinal comparisons in `orderKktPattern.ts`.
- Approximation: Deterministic exact ordering/fill graph for the supplied sparsity pattern.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless; returned ordering/fill data is fresh, no cache.
- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.overflowsBinary64

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`overflowsBinary64` forwards a value to `src/internal/binary64/overflowsBinary64.ts#overflowsBinary64`, detecting overflow to a signed infinity for finite operands. It owns shared overflow detection in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: One Boolean overflow check is requested; constant comparison.
- Shape construction: Inapplicable; no shape constructed.
- Spatial queries: Inapplicable; no spatial search used.
- Coupling: Checks the finite-operand result after one IEEE 754 operation per the module contract.
- Numerical decisions: Exact binary64 value/infinity check in `overflowsBinary64.ts`.
- Approximation: No approximation; exact overflow classification.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless; no cache.
- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.decomposeFiniteBinary64

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`decomposeFiniteBinary64` forwards a finite value to `src/internal/binary64/binary64Operations/decomposeFiniteBinary64.ts`, returning the exact signed significand and power-of-two exponent. It owns shared binary64 decomposition in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: One exact significand/exponent pair is requested; constant bit-level extraction.
- Shape construction: Inapplicable; no shape constructed.
- Spatial queries: Inapplicable; no spatial search used.
- Coupling: Sign, exponent and significand fields are coupled by the exact `significand * 2**exponent` identity.
- Numerical decisions: Exact IEEE 754 decomposition in `decomposeFiniteBinary64.ts`.
- Approximation: No approximation; exact representation.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless; no cache.
- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.preparePointHullDistance

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`preparePointHullDistance` forwards a hull to `src/internal/convex-hull/hullQueries/preparePointHullDistance.ts#preparePointHullDistance`, returning a distance reader (0 inside, else nearest boundary) with degenerate hull fallback. It owns shared point-to-hull distance preparation in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: A reusable point-to-hull distance reader is requested; hull edges/vertices are prepared once and queried per point.
- Shape construction: The hull boundary is read/prepared from the supplied XZ hull; no new volumes or faces are built.
- Spatial queries: Distance queries test containment and nearest boundary among hull sides; degenerate hulls fall back to vertex/segment distance as documented.
- Coupling: Hull orientation/sides, containment test and nearest-edge distance are coupled; inside returns 0.
- Numerical decisions: Binary64 orientation/projection distance arithmetic in hull helper.
- Approximation: Exact planar distance under binary64 arithmetic; no approximation beyond rounding.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
The returned reader reuses the prepared hull sides/closure across queries; no global cache.
- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.hullDistance2D

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`hullDistance2D` forwards two hulls to `src/internal/convex-hull/hullQueries/measureHullDistance2D.ts#measureHullDistance2D`, returning the least distance between convex hulls in the XZ plane. It owns shared 2D hull-distance measurement in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: One minimum distance is requested; evaluates hull boundary distances with degenerate vertex/segment cases.
- Shape construction: Inapplicable; measures existing hull boundaries.
- Spatial queries: Hull side/vertex comparison prunes measurement to the nearest boundary feature; overlap yields zero as defined by the hull distance helper.
- Coupling: Both hulls' sides/vertices and containment/intersection states are coupled to the minimum distance.
- Numerical decisions: Binary64 orientation/projection arithmetic in `measureHullDistance2D.ts`.
- Approximation: Exact planar minimum distance under binary64; no approximation beyond rounding.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless; no cache.
- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.preparePointInHull

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`preparePointInHull` forwards a hull to `src/internal/convex-hull/hullQueries/preparePointInHull.ts#preparePointInHull`, returning a point-in-hull predicate (always false for fewer than three hull vertices). It owns shared convex-hull containment preparation in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: A reusable containment predicate is requested; hull sides/orientation prepared once and each query checks side signs.
- Shape construction: Reads the counter-clockwise hull boundary; no geometry is constructed.
- Spatial queries: Predicate checks the point against each hull side using orientation pruning; degenerate hulls return false as documented.
- Coupling: Hull orientation and side tests are coupled so boundary points count as inside for the counter-clockwise hull.
- Numerical decisions: Binary64 orient2d/side signs in `preparePointInHull.ts`.
- Approximation: Exact membership under the hull orientation predicate; no approximation beyond binary64 orientation.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
The returned predicate owns prepared hull sides reused across queries; no global cache.
- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.preparePointSegmentDistance

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`preparePointSegmentDistance` forwards segment endpoints to `src/internal/segment-geometry/pointSegmentParameter.ts#preparePointSegmentLength`, returning a reusable point-to-segment distance reader. It owns shared point-segment distance preparation in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: A reusable distance reader is requested; endpoints snapshot once, each query projects the point onto the closed segment.
- Shape construction: Inapplicable; no shape constructed.
- Spatial queries: Direct point-to-segment projection with coincident endpoints treated as a point; no spatial index needed.
- Coupling: Endpoint snapshot/direction and clamped projection parameter are coupled to the distance result.
- Numerical decisions: Binary64 projection/norm in `pointSegmentParameter.ts`.
- Approximation: Exact point-to-segment distance under binary64; no approximation beyond rounding.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
The reader snapshots endpoints once and reuses them across queries; no global cache.
- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.polishQuadraticProgram

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`polishQuadraticProgram` forwards native primal/dual state and options to `src/internal/quadratic-program/quadraticProgram.ts#polishQuadraticProgram`, cyclically minimizing stationarity while preserving the independent feasibility/complementarity assessment. It owns shared QP polishing in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: One polished correction/result is requested; workspace/stationarity sweeps operate over data/state rows.
- Shape construction: Inapplicable; numerical correction only.
- Spatial queries: Inapplicable; no spatial search is used.
- Coupling: Native primal/signed dual, original row metadata, stationarity minimization and feasibility/complementarity reader are coupled; retained state must stay valid.
- Numerical decisions: Binary64 cycling polish using compensated products for original-system residuals, per the Clarabel-port documentation.
- Approximation: Finite polish is not a convergence proof; residual/objective-gap checks remain required, and unresolved options are reported by the helper.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless per call; caller supplies/owns state and options; no global cache.
- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.polynomialUnitRoots

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`polynomialUnitRoots` forwards ascending polynomial coefficients to `src/internal/exact-polynomials/polynomialUnitRoots.ts#polynomialUnitRoots`, finding real roots on the closed unit interval from derivative-root monotone intervals. It owns shared unit-interval root isolation in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: Real roots in `[0,1]` are requested; derivative roots partition the interval, then sign changes isolate roots.
- Shape construction: Inapplicable; polynomial root analysis only.
- Spatial queries: Inapplicable; one-dimensional interval root isolation.
- Coupling: Derivative roots, endpoint values and sign-change intervals are coupled; repeated/zero roots handled by the exact-polynomial solver contract.
- Numerical decisions: Exact-polynomial/root arithmetic in `polynomialUnitRoots.ts` (using exact time/binary64 grids as its helpers define).
- Approximation: Root decisions follow the exact-polynomial contract and report only resolved roots; no unsupported fit.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless; no cache.
- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.positiveModulo

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`positiveModulo` forwards value and period to `src/internal/scalar-arithmetic/scalarArithmetic.ts#positiveModulo`, returning `[0,period)` with negative zero normalized positive. It owns shared positive modulo in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: One wrapped value is requested; constant remainder arithmetic.
- Shape construction: Inapplicable; no shape constructed.
- Spatial queries: Inapplicable; no spatial search used.
- Coupling: One remainder plus endpoint adjustment couples value/period; callers validate positive period.
- Numerical decisions: Binary64 remainder in `scalarArithmetic`.
- Approximation: No approximation; exact cyclic result in binary64.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless; no cache.
- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.quaternionFromBasis

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`quaternionFromBasis` forwards orthonormal basis columns to `src/internal/rotation/rotationOperations.ts#quaternionFromBasis`, returning the unit quaternion via Shepperd's method. It owns shared basis-to-quaternion conversion in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: One unit quaternion is requested; determinant/diagonal branch selection and square-root/scale arithmetic.
- Shape construction: Inapplicable; rotation representation conversion only.
- Spatial queries: Inapplicable; no spatial search used.
- Coupling: Basis columns couple through orthonormal rotation matrix; Shepperd branch selection couples to largest diagonal to avoid small divisors.
- Numerical decisions: Binary64 Shepperd method in `rotationOperations.ts`.
- Approximation: No approximation beyond binary64 arithmetic; input basis is assumed orthonormal.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless; fresh quaternion per call, no cache.
- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.quaternionInterpolationCriticalRatios

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`quaternionInterpolationCriticalRatios` forwards two nearly-unit quaternion keys to `src/internal/rotation/rotationOperations.ts#quaternionInterpolationCriticalRatios`, returning interior ratios where a slerp component is stationary. It owns shared quaternion interpolation critical-point analysis in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: Critical ratios in the interior are requested; computes dot/arc terms and solves derivative stationary points per component.
- Shape construction: Inapplicable; scalar ratio analysis only.
- Spatial queries: Inapplicable; no spatial search used.
- Coupling: Endpoint sign (shorter arc), near-parallel branch and per-component derivative conditions are coupled.
- Numerical decisions: Binary64 quaternion/trig algebra in `rotationOperations.ts`.
- Approximation: Near-parallel branch follows the helper's documented limiting formula; no other approximation beyond binary64.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless; no cache.
- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.reduceQrDesign

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`reduceQrDesign` forwards design rows and right side to `src/internal/dense-linear-algebra/matrixReduction.ts#reduceQrDesign`, compressing least-squares rows via streaming Givens rotations. It owns shared QR design reduction in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: One reduced upper design and transformed right side are requested; Givens rotations process each observation row.
- Shape construction: Inapplicable; dense linear-algebra reduction only.
- Spatial queries: Inapplicable; no spatial search used.
- Coupling: Orthogonal Givens rotations couple design and right side while preserving the variable-dependent objective; residual orthogonal constant is tracked.
- Numerical decisions: Binary64 Givens rotations in `matrixReduction`.
- Approximation: Exact orthogonal reduction up to binary64 rounding; no approximation beyond rounding.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless per call; budget applies to work; no global cache.
- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.reduceQrDesigns

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`reduceQrDesigns` forwards design rows and multiple right sides to `src/internal/dense-linear-algebra/matrixReduction.ts#reduceQrDesigns`, sharing one Givens rotation stream across right-hand columns. It owns shared multi-RHS QR reduction in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: Reduced upper design and multiple transformed right columns are requested; one rotation stream updates all columns.
- Shape construction: Inapplicable; dense linear-algebra reduction only.
- Spatial queries: Inapplicable; no spatial search used.
- Coupling: Shared rotations couple all right sides to the same orthogonal design transformation; separate entry budgets cover design and RHS.
- Numerical decisions: Binary64 Givens rotations in `matrixReduction`.
- Approximation: Exact orthogonal reduction up to binary64 rounding.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless per call; budgets bound work; no global cache.
- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.refineQuadraticProgram

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`refineQuadraticProgram` forwards input, initial native solved state and options to `src/internal/quadratic-program/quadraticProgram.ts#refineQuadraticProgram`, polishing the native QP solution in original coordinates with full-row residuals. It owns shared QP refinement in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: A refined result is requested; polishing/validation iterates over original rows and variables.
- Shape construction: Inapplicable; numerical refinement only.
- Spatial queries: Inapplicable; no spatial search used.
- Coupling: Exact coefficient copies, intersected interval metadata, warm state and polish/pivot policies are coupled; all original rows stay in feasibility/stationarity/complementarity checks.
- Numerical decisions: Binary64 QP refinement with compensated residuals and pivot/rank conventions documented in `quadraticProgram.ts`.
- Approximation: Iterative refinement is bounded by options; unresolved/nonconverged statuses are reported in result rather than silently accepted.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless per call; caller-owned inputs/options; no global cache.
- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.resolveMeshPhysicalVertices

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`resolveMeshPhysicalVertices` forwards mesh data to `src/internal/mesh-topology/physicalMeshPartition.ts#resolveMeshPhysicalVertices`, resolving source aliases and welding remaining vertices by position into physical vertex IDs. It owns shared physical-vertex resolution in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: Per-render-vertex physical IDs are requested; one pass over vertices/aliases with position welding.
- Shape construction: Inapplicable; vertex identity resolution only, no mesh constructed.
- Spatial queries: Inapplicable; position-weld grouping rather than spatial query pruning.
- Coupling: Source alias interning order, position welding and first-render-occurrence IDs are coupled; a position-known vertex never shares an alias group per documented rules.
- Numerical decisions: Binary64 weld/position comparisons in `physicalMeshPartition`.
- Approximation: No geometry approximation; identity resolution follows the exact documented weld/alias rules.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless; fresh resolved record per call, no cache.
- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.rigidTransformVelocity

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`rigidTransformVelocity` forwards two rigid frames over an interval to `src/internal/rigid-transforms/rigidMotionGeometry.ts#rigidTransformVelocity`, returning world translation secant in m/s and shortest-arc rotation secant in rad/s. It owns shared rigid velocity measurement in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: Translation and rotation secants are requested; differences/shortest arc divided by positive interval.
- Shape construction: Inapplicable; velocity measurement only.
- Spatial queries: Inapplicable; no spatial search used.
- Coupling: Both frames must describe the same rigid identity in world coordinates; relative rotation/translation and interval are coupled.
- Numerical decisions: Binary64 differences/quaternion shortest-arc arithmetic in `rigidMotionGeometry`.
- Approximation: Secant velocities over the interval are the defined finite-difference quantity; no other approximation.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless; no cache.
- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.roundToThousandths

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`roundToThousandths` forwards a measurement to `src/internal/scalar-arithmetic/scalarArithmetic.ts#roundToThousandths`, quoting it to three decimal places using binary64 scaling and `Math.round`. It owns shared prose rounding in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: One scaled/rounded prose number is requested; constant multiply/round/divide.
- Shape construction: Inapplicable; no shape constructed.
- Spatial queries: Inapplicable; no spatial search used.
- Coupling: Value couples to decimal scaling and `Math.round` for the three-place prose rule.
- Numerical decisions: Binary64 scaling and `Math.round` per contract; rounding of scaled binary64 value is documented.
- Approximation: Intentional three-decimal prose rounding; no hidden precision claim.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless; no cache.
- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.seededValue

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`seededValue` forwards ordered seed parts to `src/internal/numeric-seeds/seedMixing.ts#seededValue`, returning one deterministic half-open `[0,1)` sample. It owns shared deterministic sample hashing in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: One deterministic sample is requested; folds all ordered seed parts via integer mixing.
- Shape construction: Inapplicable; no shape constructed.
- Spatial queries: Inapplicable; no spatial search used.
- Coupling: Ordered seed parts and domain constant (caller responsibility) couple deterministically into mixed state and `[0,1)` conversion.
- Numerical decisions: Deterministic integer mixing in `seedMixing.ts`.
- Approximation: No approximation; deterministic mapping to half-open sample.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless; pure per call, no cache.
- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.segmentSegmentDistance

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`segmentSegmentDistance` forwards four endpoints to `src/internal/segment-geometry/segmentDistanceOperations.ts#segmentSegmentDistance`, returning the minimum separation of bounded segments in one metre frame. It owns shared segment-segment distance in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: One minimum distance is requested; solves the closest-pair parameter system with collapsed/parallel handling.
- Shape construction: Inapplicable; no shape constructed.
- Spatial queries: Direct segment-pair closest-distance computation without spatial pruning.
- Coupling: Shared closest-pair calculation couples endpoints/parameters and distance; witnesses are also exposed by `closestPointsBetweenSegments` from the same owner.
- Numerical decisions: Binary64 parameter solve/precision contract in `segmentDistanceOperations`.
- Approximation: Exact closest distance under the documented binary64 precision; degenerate segments handled explicitly.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless; no cache.
- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.segmentSegmentDistanceSquared

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`segmentSegmentDistanceSquared` forwards four endpoints to `src/internal/segment-geometry/closestSegmentDistanceSquared.ts#closestSegmentDistanceSquared`, returning squared separation in square metres. It owns shared squared segment distance in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: One squared separation is requested; same closest-pair solve with squared output.
- Shape construction: Inapplicable; no shape constructed.
- Spatial queries: Direct bounded segment-pair calculation without spatial pruning.
- Coupling: Bounded parameters couple into squared distance; coincident endpoints collapse to a point.
- Numerical decisions: Binary64 squared-distance solve with the arithmetic limits documented by the helper.
- Approximation: Exact squared distance under the documented binary64 precision.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless; no cache.
- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.prepareSegmentSegmentDistanceBelow

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`prepareSegmentSegmentDistanceBelow` forwards a radius to `src/internal/segment-geometry/closestSegmentDistanceSquared.ts#prepareSegmentDistanceSquaredBelow`, returning a reusable strict separation-test factory for closed segments. It owns shared segment-distance threshold preparation in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: A reusable strict-distance-below predicate factory is requested; radius threshold is prepared once.
- Shape construction: Inapplicable; no shape constructed.
- Spatial queries: Direct segment-pair squared distance compared to the prepared threshold; no spatial index.
- Coupling: Radius threshold couples to squared distance comparison in the shared closest-pair solve; strict separation semantics follow the helper.
- Numerical decisions: Binary64 threshold/closest-pair arithmetic with the shared precision/failure contract.
- Approximation: No approximation beyond the helper's documented binary64 precision.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
The returned predicate reuses its prepared threshold across segment-pair queries; no global cache.
- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.preparePointSegmentDistanceSquared

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`preparePointSegmentDistanceSquared` forwards endpoints to `src/internal/segment-geometry/pointSegmentParameter.ts#preparePointSegmentSquaredLength`, returning a reusable squared point-to-segment distance reader. It owns shared squared point-segment distance preparation in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: A reusable squared-distance reader is requested; endpoints snapshot once and each query projects the point.
- Shape construction: Inapplicable; no shape constructed.
- Spatial queries: Direct point-to-segment projection with coincident endpoints as a point; no spatial index.
- Coupling: Endpoint snapshot/direction and clamped projection couple to squared distance output.
- Numerical decisions: Binary64 projection/squared-norm in `pointSegmentParameter`.
- Approximation: Exact squared distance under binary64 arithmetic.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
The reader snapshots endpoints once and reuses them across queries; no global cache.
- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.solveBoundedDisplacement

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`solveBoundedDisplacement` forwards input to `src/internal/quadratic-program/solveBoundedDisplacement.ts#solveBoundedDisplacement`, minimizing weighted squared travel under box/row constraints by grouped worst-condition rounds. It owns shared bounded displacement solving in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: One bounded displacement solution/result is requested; iterates grouped atom/row conditions under curvature/mass/bounds.
- Shape construction: Inapplicable; bounded optimization, no geometric shape.
- Spatial queries: Inapplicable; no spatial search used.
- Coupling: Strictly positive masses, box bounds, row direction/distance constraints and grouping identities are coupled by group worst-condition updates.
- Numerical decisions: Binary64 quadratic-program iteration in `solveBoundedDisplacement.ts`; convergence/limit statuses reported per contract.
- Approximation: Iterative solve reports its termination status/tolerance; no unsupported exactness claim.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless per call; no cache.
- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.solveQuadraticInterior

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`solveQuadraticInterior` forwards conic data and options to `src/internal/quadratic-program/quadraticProgram.ts#solveQuadraticInterior`, running gauge-fixed homogeneous predictor-corrector interior-point solves. It owns shared interior-point QP solving in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: A cold homogeneous interior-point solve is requested; iterations process sparse KKT/cone rows until budget/termination.
- Shape construction: Inapplicable; numerical solve only.
- Spatial queries: Inapplicable; no spatial search used.
- Coupling: Conic data, gauge fixing, KKT factor/equilibration and predictor-corrector step are coupled; residual/termination reported per solve output.
- Numerical decisions: Binary64 Clarabel-port interior-point arithmetic with compensated residuals where needed in `quadraticProgram`.
- Approximation: Iterative interior-point termination is tolerance/budget based; returned status/residuals expose unresolved convergence rather than hiding it.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless per cold solve; no hidden global state; caller supplies explicit prepared factors/workspace where reuse is intended.
- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.solveQuadraticKernel

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`solveQuadraticKernel` forwards input to `src/internal/quadratic-program/quadraticProgram.ts#solveQuadraticKernel`, solving an admitted interval CSC problem in engine-owned TypeScript with conic expansion and residual checks. It owns shared kernel QP solving in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: Kernel solve result/diagnostics are requested; performs admission, conic expansion, factorization and iterations over declared sparsity.
- Shape construction: Inapplicable; numerical optimization only.
- Spatial queries: Inapplicable; sparse KKT operations replace spatial search.
- Coupling: Original interval/CSC semantics, conic expansion, reversible reconstruction and original-row residual checks are coupled.
- Numerical decisions: Binary64 TypeScript solver with Clarabel-port constants/precision in `quadraticProgram`.
- Approximation: Iterative termination statuses/residuals are returned; no hidden precision guarantee beyond the solver contract.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless per call; explicit preparation APIs provide reuse; no global cache.
- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.solveQuadraticProgram

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`solveQuadraticProgram` forwards a diagonal quadratic program to `src/internal/quadratic-program/quadraticProgram.ts#solveQuadraticProgram`, solving a nonempty PSD diagonal program under 1e30 coefficient/endpoint admission and returning status/itinerate/residuals. It owns shared one-shot QP solving in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: Solver result/status/residuals are requested; diagonal sparse-program admission and interior-point iterations process declared entries.
- Shape construction: Inapplicable; numerical optimization only.
- Spatial queries: Inapplicable; no spatial search used.
- Coupling: Diagonal PSD structure, constraints/bounds, scaling and original-coordinate diagnostics are coupled; sparse/duplicate/reversed/inadmissible inputs refuse.
- Numerical decisions: Binary64 solver with magnitude sentinel 1e30 admission and Clarabel-port algorithm in `quadraticProgram`.
- Approximation: Status 1 is solved; other statuses/residuals are retained without converting them into a geometric validity certificate, as documented.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless per call; repeated solves use `prepareEqualityQuadraticProgram`; no global cache.
- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.prepareEqualityQuadraticProgram

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`prepareEqualityQuadraticProgram` forwards input to `src/internal/quadratic-program/quadraticProgram.ts#prepareEqualityQuadraticProgram`, snapshotting coefficient/scales and zero-cone KKT factors for repeated right-hand-side solves. It owns shared equality-QP preparation in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: A prepared repeated-solve object is requested; snapshot, Ruiz scaling and KKT factor are built once.
- Shape construction: Inapplicable; numerical preparation only.
- Spatial queries: Inapplicable; no spatial search used.
- Coupling: Fixed objective/row coefficients, Ruiz scales and KKT factor couple per subsequent solve; both endpoints must be same finite value.
- Numerical decisions: Binary64 factorization/scaling in `quadraticProgram`.
- Approximation: Preparation is exact snapshot/factor construction; subsequent solve accuracy/status follows the same diagnostics as one-shot solve.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
The returned prepared object owns its coefficient snapshot and KKT factor for reuse across right-hand-side solves; no global cache.
- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.solveQuadraticStep

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`solveQuadraticStep` forwards data, state, reading, KKT solve callback, constant RHS, sigma/mu/damping and optional affine state to `src/internal/quadratic-program/quadraticProgram.ts#solveQuadraticStep`, computing an affine/combined homogeneous Newton direction. It owns shared interior-point step computation in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: One next quadratic state/direction is requested; condensed Schur solve plus direction updates.
- Shape construction: Inapplicable; numerical step computation only.
- Spatial queries: Inapplicable; no spatial search used.
- Coupling: Data, current reading/state, factorized KKT callback, Schur denominator and Mehrotra affine correction are coupled; damping/step parameters feed homogeneous direction.
- Numerical decisions: Binary64 Schur complement with twofold sum for denominator cancellation and plain binary64 numerator/direction updates in `quadraticProgram`.
- Approximation: Step is the exact condensed formula in binary64; unresolvable/invalid factor callback returns undefined as implemented.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless; uses caller-provided factor/state and allocates step state for that iteration; no global cache.
- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.solveQuadraticWorkingSetStep

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`solveQuadraticWorkingSetStep` forwards diagonal/linear/rows/bounds/free/preceding data to `src/internal/quadratic-program/quadraticProgram.ts#solveQuadraticWorkingSetStep`, minimizing the PSD objective on a working space using Householder QR of scaled rows. It owns shared working-set QP step computation in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: One working-set step result is requested; QR/factorization and flat-column handling over free/active sets.
- Shape construction: Inapplicable; numerical optimization only.
- Spatial queries: Inapplicable; no spatial search used.
- Coupling: Diagonal/linear objective, working rows, bounds, free flags and preceding step are coupled; exact flat columns retain coordinates when linear term is zero.
- Numerical decisions: Binary64 Householder QR/least-residual dual projection with LAPACK DGEQP3 conventions as documented.
- Approximation: Working-set step is computed to the documented finite-arithmetic accuracy; no convergence/optimality certificate beyond the returned step and its stated qualifications.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless per call; inputs are borrowed after QP validation; no global cache.
- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.srgbHexToLinearColor

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`srgbHexToLinearColor` forwards a hex swatch to `src/internal/color-transfer/srgbColor.ts#srgbHexToLinearColor`, decoding `#RRGGBB` into linear RGB channels. It owns shared sRGB decoding in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: One linear RGB color is requested; parses six hex digits, applies inverse sRGB transfer per channel.
- Shape construction: Inapplicable; color transfer only.
- Spatial queries: Inapplicable; no spatial search used.
- Coupling: Three display-encoded channels independently couple through the inverse transfer; invalid hex form is rejected per helper.
- Numerical decisions: Binary64 inverse-transfer arithmetic in `srgbColor.ts`.
- Approximation: Exact inverse of documented sRGB display encoding within binary64; quantization was in the encoded bytes.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless; no cache.
- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.weldMeshVertices

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`weldMeshVertices` forwards positions to `src/internal/mesh-topology/physicalMeshPartition.ts#weldMeshVertices`, numbering distinct points in first-occurrence order with axis-wise tolerance `1e-12` of largest coordinate. It owns shared mesh vertex welding in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: One weld mapping/count is requested; scans finite XYZ triples and compares against earlier representatives within scale-derived tolerance.
- Shape construction: Inapplicable; vertex identity/welding only, no mesh constructed.
- Spatial queries: Welding compares points by tolerance; implementation uses its spatial/representative lookup structures as defined in `physicalMeshPartition`.
- Coupling: Coordinate scale and `1e-12` tolerance couple to equivalence; first-occurrence order fixes assigned IDs.
- Numerical decisions: Binary64 tolerance `1e-12 * max coordinate` per documented rule in `physicalMeshPartition`.
- Approximation: Welding is explicitly tolerance-based; no hidden tighter equality is claimed.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless; returns fresh weld data, no cache.
- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.radians

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`radians` forwards degrees to `src/internal/scalar-arithmetic/scalarArithmetic.ts#radians`, converting degrees to radians. It owns shared angle conversion in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: One radian value is requested; one multiply by `pi/180`.
- Shape construction: Inapplicable; no shape constructed.
- Spatial queries: Inapplicable; no spatial search used.
- Coupling: Degree input couples to the constant `DEG2RAD` conversion.
- Numerical decisions: Binary64 multiplication in `scalarArithmetic` (three.js MathUtils port).
- Approximation: No approximation beyond binary64 rounding.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless; no cache.
- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.degrees

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`degrees` forwards radians to `src/internal/scalar-arithmetic/scalarArithmetic.ts#degrees`, converting radians to degrees. It owns shared angle conversion in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: One degree value is requested; one multiply by `180/pi`.
- Shape construction: Inapplicable; no shape constructed.
- Spatial queries: Inapplicable; no spatial search used.
- Coupling: Radian input couples to the constant conversion factor.
- Numerical decisions: Binary64 multiplication in `scalarArithmetic` (three.js MathUtils port).
- Approximation: No approximation beyond binary64 rounding.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless; no cache.
- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.wrapDegrees

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`wrapDegrees` forwards degrees to `src/internal/scalar-arithmetic/scalarArithmetic.ts#wrapDegrees`, wrapping to the half-open `[-180,180)` shortest-turn interval. It owns shared degree wrapping in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: One wrapped degree value is requested; remainder/boundary adjustment over the 360-degree period.
- Shape construction: Inapplicable; no shape constructed.
- Spatial queries: Inapplicable; no spatial search used.
- Coupling: Input and 360-degree period couple with half-open boundary normalization.
- Numerical decisions: Binary64 remainder normalization in `scalarArithmetic`.
- Approximation: No approximation; exact half-open wrapping in binary64.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless; no cache.
- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.shortestDegrees

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`shortestDegrees` forwards degrees to `src/internal/scalar-arithmetic/scalarArithmetic.ts#shortestDegrees`, wrapping to the half-open `(-180,180]` interval keeping a half turn positive. It owns shared shortest-degree normalization in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: One wrapped degree value is requested; remainder/boundary adjustment over the 360-degree period.
- Shape construction: Inapplicable; no shape constructed.
- Spatial queries: Inapplicable; no spatial search used.
- Coupling: Input and period couple with the `(-180,180]` endpoint convention.
- Numerical decisions: Binary64 remainder normalization in `scalarArithmetic`.
- Approximation: No approximation; exact half-open wrapping in binary64.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless; no cache.
- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.clamp

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`clamp` forwards value and interval bounds to `src/internal/scalar-arithmetic/scalarArithmetic.ts#clamp`, bounding a scalar to `[low, high]`. It owns shared scalar clamping in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: One clamped scalar is requested; two comparisons.
- Shape construction: Inapplicable; no shape constructed.
- Spatial queries: Inapplicable; no spatial search used.
- Coupling: Low/high bounds couple value selection.
- Numerical decisions: Binary64 comparisons in `scalarArithmetic`.
- Approximation: Exact clamping; no approximation.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless; no cache.
- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.orient2d

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`orient2d` forwards three planar points to `src/internal/convex-hull/hullQueries/orient2d.ts#orient2d`, returning twice the signed triangle area with exact-sign handling near cancellation/overflow. It owns shared planar orientation in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: One signed doubled area is requested; ordinary cross evaluation with exact dyadic fallback on overflow/underflow/cancellation.
- Shape construction: Inapplicable; no shape constructed.
- Spatial queries: Inapplicable; no spatial search used.
- Coupling: Three points couple through the 2D determinant; fallback preserves exact sign/magnitude relation.
- Numerical decisions: Binary64 cross with adapted exact/dyadic handling in `hullQueries/orient2d.ts`.
- Approximation: Ordinary cancellation can round to zero only as stated; overflow/underflow uses rounded exact evaluation, preserving sign as implemented.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless; no cache.
- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.fitsBinary64Product

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`fitsBinary64Product` forwards two factors to `src/internal/binary64/binary64Operations/fitsBinary64Product.ts`, returning whether their rounded product fits binary64 with a zero-factor fast path. It owns shared product-range admission in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: One Boolean fits decision is requested; fast zero shortcut or rounded quotient tie check.
- Shape construction: Inapplicable; no shape constructed.
- Spatial queries: Inapplicable; no spatial search used.
- Coupling: Factors and rounded product/quotient couple to the overflow/tie decision.
- Numerical decisions: Binary64 overflow check/tie handling in `fitsBinary64Product.ts`.
- Approximation: No approximation; exact fits classification under the helper's definition.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless; no cache.
- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.periodicWidth

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`periodicWidth` forwards knot array, count, period and index to `src/internal/scalar-arithmetic/scalarArithmetic.ts#periodicWidth`, returning the width from knot `k` to the next knot with last segment wrapping to the next period. It owns shared periodic knot-width arithmetic in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: One segment width is requested; lookup and subtraction/period add.
- Shape construction: Inapplicable; no shape constructed.
- Spatial queries: Inapplicable; direct index lookup.
- Coupling: Knot index, count and period wrap couple to the width.
- Numerical decisions: Binary64 subtraction/addition in `scalarArithmetic`.
- Approximation: Exact width arithmetic in binary64.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless; no cache.
- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.pinnedElasticaChord

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`pinnedElasticaChord` forwards parameter `m` to `src/internal/elastic-curves/pinnedElastica.ts#pinnedElasticaChord`, returning the chord-to-arc ratio for a pinned elastica parameter. It owns shared pinned-elastica chord evaluation in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: One chord ratio is requested; evaluates the pinned-elastica chord formula/elliptic terms in the helper.
- Shape construction: Inapplicable; scalar curve parameter function only.
- Spatial queries: Inapplicable; no spatial search used.
- Coupling: Parameter `m` couples to the elliptic-integral/chord ratio formulation in `pinnedElastica`.
- Numerical decisions: Binary64/elliptic evaluation in `internal/elastic-curves/pinnedElastica`.
- Approximation: Uses the pinned-elastica formulation and its documented parameter domain; no hidden fit beyond the model definition.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless; no cache.
- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.preparePinnedElasticaParameter

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`preparePinnedElasticaParameter` calls `src/internal/elastic-curves/pinnedElastica.ts#preparePinnedElasticaParameter`, returning a reader inverting the first-mode chord ratio (zero for ratios >=1; domain validation). It owns shared pinned-elastica parameter inversion in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: One reusable inverse reader is requested; each ratio inverts the monotone chord function to tolerance.
- Shape construction: Inapplicable; scalar parameter inversion only.
- Spatial queries: Inapplicable; one-dimensional root inversion.
- Coupling: Ratio/chord relation, monotone bracket/domain (`PINNED_ELASTICA_HIGHEST`, lower endpoint) and root-solver tolerance are coupled; invalid ratios throw.
- Numerical decisions: Binary64/elliptic root solve with `PINNED_ELASTICA_TOLERANCE` documented by the module.
- Approximation: Inversion returns a root within the stated tolerance; outside-domain ratios refuse rather than extrapolate.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
The returned reader reuses prepared helper data across ratio calls; no global cache.
- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.preparePinnedElasticaSlope

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`preparePinnedElasticaSlope` forwards parameter `m` to `src/internal/elastic-curves/pinnedElastica.ts#preparePinnedElasticaSlope`, returning a reader for the tangent angle at a ratio of the arc. It owns shared pinned-elastica slope preparation in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: One reusable tangent-angle reader is requested; parameter `m` prepares elliptic terms once and each ratio evaluates the angle.
- Shape construction: Inapplicable; scalar curve slope only.
- Spatial queries: Inapplicable; no spatial search used.
- Coupling: `m`, ratio and elliptic/angle formulation couple through the pinned-elastica law.
- Numerical decisions: Binary64/elliptic evaluation in `pinnedElastica`.
- Approximation: Follows the pinned-elastica model definition; domain errors reject per helper.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
The returned reader snapshots `m` once and reuses it across ratio calls; no global cache.
- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.pinnedElasticaCurvature

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`pinnedElasticaCurvature` forwards `m` and arc length to `src/internal/elastic-curves/pinnedElastica.ts#pinnedElasticaCurvature`, returning the greatest curvature per metre and throwing `RangeError` for zero/negative length. It owns shared pinned-elastica curvature evaluation in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: One greatest curvature scalar is requested; parameter/elliptic evaluation scaled by arc length.
- Shape construction: Inapplicable; scalar curvature only.
- Spatial queries: Inapplicable; no spatial search used.
- Coupling: `m` and length couple through per-metre scaling; zero/negative length refuses with `RangeError`.
- Numerical decisions: Binary64/elliptic arithmetic in `pinnedElastica`.
- Approximation: Follows the pinned-elastica curvature model; domain/length errors refuse.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless; no cache.
- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.tetrahedralizeDelaunay

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`tetrahedralizeDelaunay` forwards 3D points to `src/internal/delaunay/delaunayTetrahedra.ts#tetrahedralizeDelaunay`, tetrahedralizing in given order with exact orientation/incircle predicates. It owns shared 3D Delaunay tetrahedralization in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: One tetrahedralized mesh is requested; incremental insertion visits conflicting tetrahedra using exact orientation/insphere predicates.
- Shape construction: Tetrahedra are built from inserted points with exact predicate orientation and cavity retriangulation; input order preserved as documented.
- Spatial queries: Delaunay insertion walks/locates conflicting cells rather than testing all tetrahedra; predicates use binary64 filters with exact fallback (`orient3d`, `insphere`).
- Coupling: Points, tetrahedron orientation, circumsphere containment and insertion order are coupled by the incremental Delaunay invariant.
- Numerical decisions: Exact `orient3d`/`insphere` predicates with BigInt/filter fallback in `internal/binary64`/delaunay modules.
- Approximation: Exact Delaunay predicates; degeneracy handling follows the tetrahedralization implementation's documented rules.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless per call; returned mesh is fresh, no global cache.
- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.delaunayNeighbours

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`delaunayNeighbours` forwards a tetrahedralized mesh and point count to `src/internal/delaunay/delaunayTetrahedra.ts#delaunayNeighboursImplementation`, returning each point's neighbors in ascending order. It owns shared Delaunay adjacency extraction in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: One neighbor list per point is requested; scans tetrahedron edges once and deduplicates/sorts.
- Shape construction: Inapplicable; adjacency read from the existing mesh.
- Spatial queries: Inapplicable; topology traversal, no spatial search.
- Coupling: Mesh tetrahedra and requested `n` determine neighbor sets; ascending order coupling fixed by sort.
- Numerical decisions: Exact integer indices/edge membership in `delaunayTetrahedra`.
- Approximation: No approximation; exact adjacency of the supplied mesh.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless; fresh neighbor arrays per call, no cache.
- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.delaunayVolume

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`delaunayVolume` forwards points and tetrahedron corner indices to `src/internal/delaunay/delaunayTetrahedra.ts#delaunayVolumeImplementation`, returning six times the signed volume. It owns shared tetrahedron volume orientation in Geometry and performs no volume, mass or inertia work beyond the requested geometric signed-measure query.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: One signed six-times-volume scalar is requested; one determinant over four points.
- Shape construction: Inapplicable; measures supplied tetrahedron corners only.
- Spatial queries: Inapplicable; no spatial search used.
- Coupling: Four corner coordinates couple through the oriented determinant; corner order determines sign.
- Numerical decisions: Binary64/exact-oriented determinant arithmetic in `delaunayTetrahedra`.
- Approximation: Exact sign/oriented measure in the implementation; no approximation beyond binary64 rounding where applicable.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless; no cache.
- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.orientDelaunayTetrahedron

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`orientDelaunayTetrahedron` forwards points and corner indices to `src/internal/delaunay/delaunayTetrahedra.ts#orientDelaunayTetrahedronImplementation`, returning corner order with positive signed volume. It owns shared tetrahedron orientation in Geometry and performs no volume, mass or inertia work beyond the requested signed-volume orientation check.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: One oriented corner tuple is requested; evaluates signed volume and swaps when negative.
- Shape construction: Inapplicable; reorders supplied tetrahedron indices only.
- Spatial queries: Inapplicable; no spatial search used.
- Coupling: Corner order and signed-volume sign are coupled; zero/degenerate orientation follows helper convention.
- Numerical decisions: Shared signed-volume arithmetic in `delaunayTetrahedra`.
- Approximation: Exact orientation decision via the shared volume helper; no geometric approximation.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless; no cache.
- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.prepareDelaunayCircumscribes

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`prepareDelaunayCircumscribes` forwards points and tetrahedron indices to `src/internal/delaunay/delaunayTetrahedra.ts#prepareDelaunayCircumscribesImplementation`, returning a predicate for strict circumsphere containment. It owns shared Delaunay insphere preparation in Geometry and performs no volume, mass or inertia work beyond the requested circumsphere predicate.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: A reusable strict-inside-circumsphere predicate is requested; tetrahedron sphere data prepared once and each query evaluates one insphere predicate.
- Shape construction: Inapplicable; geometric predicate preparation, no shape constructed.
- Spatial queries: Direct insphere test against the prepared tetrahedron; no spatial index needed.
- Coupling: Four tetrahedron points/circumsphere and query point couple through exact insphere determinant.
- Numerical decisions: Exact `insphere` predicate with binary64 filter/exact fallback in `internal/binary64`/delaunay modules.
- Approximation: No approximation; strict containment follows exact predicate arithmetic.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
The returned predicate reuses prepared tetrahedron data across point queries; no global cache.
- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.prepareDecomposeSwingTwist

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`prepareDecomposeSwingTwist` forwards an axis to `src/internal/rotation/prepareSplitSwingTwist.ts#prepareSplitSwingTwist`, returning a reader splitting rotations into swing and twist about that axis. It owns shared swing-twist decomposition preparation in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: One reusable decomposition reader is requested; axis is normalized/admitted once, each rotation splits into swing/twist quaternions.
- Shape construction: Inapplicable; rotation decomposition only.
- Spatial queries: Inapplicable; no spatial search used.
- Coupling: Snapshot axis and input rotation couple through quaternion projection onto twist axis and residual swing.
- Numerical decisions: Binary64 quaternion projection arithmetic in `prepareSplitSwingTwist.ts`.
- Approximation: Exact swing-twist split for unit rotations within binary64; no additional approximation.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
The returned reader snapshots the axis once for reuse across rotation calls; no global cache.
- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.prepareSwingTwistComponent

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`prepareSwingTwistComponent` forwards an axis to `src/internal/rotation/prepareSwingTwistProjection.ts#prepareSwingTwistProjection`, returning a reader for only the twist component or null when projection vanishes. It owns shared twist projection preparation in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: One reusable twist reader is requested; axis is normalized/admitted once, each rotation queries its twist.
- Shape construction: Inapplicable; rotation projection only.
- Spatial queries: Inapplicable; no spatial search used.
- Coupling: Axis projection and rotation quaternion couple; vanishing projection returns null as documented.
- Numerical decisions: Binary64 quaternion projection in `prepareSwingTwistProjection.ts`.
- Approximation: Exact twist projection for unit rotations within binary64; null reports undefined twist case.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
The returned reader snapshots the axis once and reuses it across rotation calls; no global cache.
- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.prepareLinearSystem

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`prepareLinearSystem` forwards square matrix rows to `src/internal/dense-linear-algebra/prepareDenseSolver.ts#prepareDenseSolver`, returning a reusable partial-pivot Gaussian-elimination solver or null under the pivot rounding rule. It owns shared dense linear-system preparation in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: One reusable solver is requested; matrix is factorized once with row/column permutation and elimination factors.
- Shape construction: Inapplicable; dense factorization only.
- Spatial queries: Inapplicable; no spatial search used.
- Coupling: Pivots, permutation and elimination factors couple matrix rows to later right-hand sides; null means a pivot no greater than its own rounding.
- Numerical decisions: Binary64 partial-pivot elimination with strict pivot refusal in `prepareDenseSolver.ts`; rule independent of row/column units, not a rank certificate.
- Approximation: No approximate solve is returned when pivot is unresolved; null refusal is explicit.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
The returned solver owns the matrix copy/factorization and reuses permutations/factors for each right-hand side; source matrix may change after preparation. No global cache.
- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.prepareLinearSystemPair

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`prepareLinearSystemPair` forwards square matrix rows to `src/internal/dense-linear-algebra/prepareDenseSolverPair.ts#prepareDenseSolverPair`, returning a solver with both normal and transposed solves or null. It owns shared paired dense-system preparation in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: One paired solver is requested; one matrix factorization serves repeated normal and transposed right-hand sides.
- Shape construction: Inapplicable; dense factorization only.
- Spatial queries: Inapplicable; no spatial search used.
- Coupling: Pivots/permutations and triangular factors couple both solve paths; premises and null pivot rule match `prepareLinearSystem`.
- Numerical decisions: Binary64 partial-pivot elimination in `prepareDenseSolverPair.ts`; same strict pivot refusal.
- Approximation: Null refusal when pivot unresolved; no approximation beyond binary64 solve arithmetic.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
The returned solver owns one factorization reused for both normal/transposed right-hand sides; no global cache.
- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.solveLinearSystem

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`solveLinearSystem` forwards square rows and right-hand side to `src/internal/dense-linear-algebra/solveDenseSystem.ts#solveDenseSystem`, returning the solution without retained factors or solver closure. It owns shared one-shot dense linear solves in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: One solution vector is requested; copies/updates right-hand side with elimination and back substitution.
- Shape construction: Inapplicable; linear solve only.
- Spatial queries: Inapplicable; no spatial search used.
- Coupling: Matrix rows, right-hand side and pivot rule couple into the solve; right-hand side participates in row updates before solving.
- Numerical decisions: Binary64 partial-pivot elimination with the same strict pivot refusal as `prepareLinearSystem`.
- Approximation: No approximate solution when pivot unresolved; null/refusal returned per contract.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless; no retained factors or cache.
- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.prepareTransformedBoxBounds

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`prepareTransformedBoxBounds` forwards a subject box to `src/internal/rigid-transforms/rigidMotionGeometry.ts#prepareTransformedBoxBounds`, returning a reader that carries all eight local corners through a column-major affine matrix and bounds them. It owns shared transformed-box bounds preparation in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: A reusable transformed-bounds reader is requested; local box corners snapshot once, each query transforms them.
- Shape construction: Box bounds are derived from transformed corners; negative axis scales retain ordered bounds; no surface mesh built.
- Spatial queries: Inapplicable; direct corner transform/bounds, not a spatial index.
- Coupling: Local box corner set and column-major affine matrix (final row ignored) couple to bounds; NaN coordinates propagate into result.
- Numerical decisions: Binary64 affine transform/min/max in `rigidMotionGeometry`.
- Approximation: No approximation beyond binary64 arithmetic; NaN propagation is explicit.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
The reader snapshots the local box once and reuses it across matrix queries; no global cache.
- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.rotationBetween

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`rotationBetween` forwards two finite vectors to `src/internal/rotation/shortestArcBetween.ts#shortestArcBetween`, returning the shortest-arc quaternion using atan2 without a near-parallel deadzone. It owns shared shortest-arc construction in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: One rotation quaternion is requested; normalized vector cross/dot and atan2 determine sine/cosine.
- Shape construction: Inapplicable; rotation value only.
- Spatial queries: Inapplicable; no spatial search used.
- Coupling: Normalized source/target vectors couple through the half-angle axis; degenerate zero/parallel return identity and exact antiparallel uses deterministic perpendicular half-turn.
- Numerical decisions: Binary64 atan2/normalization in `shortestArcBetween.ts`.
- Approximation: No approximation beyond binary64; degenerate conventions explicitly documented.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless; no cache.
- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.pow

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`pow` forwards base and exponent to `src/internal/binary64/binary64Operations/powBinary64.ts`, porting V8/fdlibm `pow` for cross-host identical results. It owns shared deterministic exponentiation in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: One power result is requested; deterministic polynomial/log decomposition per fdlibm port.
- Shape construction: Inapplicable; scalar math only.
- Spatial queries: Inapplicable; no spatial search used.
- Coupling: Base/exponent signs and special cases couple through exponent-splitting/log/exp steps; ECMAScript special cases 1-19 preserved.
- Numerical decisions: Deterministic binary64 fdlibm arithmetic in `powBinary64.ts`.
- Approximation: Host-independent binary64 approximation with specialized exact cases (`exponent==2`, `0.5`), as ported.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless; no cache.
- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.sin

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`sin` forwards an angle to `src/internal/binary64/binary64Operations/sinBinary64.ts`, porting deterministic range reduction and sine evaluation for identical IEEE 754 binary64 results across hosts. It owns shared deterministic sine in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: One sine value is requested; argument reduction plus polynomial/special handling.
- Shape construction: Inapplicable; scalar math only.
- Spatial queries: Inapplicable; no spatial search used.
- Coupling: Reduced angle and quadrant signs couple to output; reduction helper covers huge finite angles.
- Numerical decisions: Deterministic binary64 polynomial/reduction arithmetic in `sinBinary64.ts`.
- Approximation: Error below one ulp for every finite angle as documented; no host-dependent Math.sin shortcut.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless; no cache.
- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.cos

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`cos` forwards an angle to `src/internal/binary64/binary64Operations/cosBinary64.ts`, porting deterministic cosine with identical results across IEEE 754 hosts. It owns shared deterministic cosine in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: One cosine value is requested; argument reduction plus polynomial/special handling.
- Shape construction: Inapplicable; scalar math only.
- Spatial queries: Inapplicable; no spatial search used.
- Coupling: Reduced angle and quadrant signs couple to output consistently with `sin`.
- Numerical decisions: Deterministic binary64 polynomial/reduction arithmetic in `cosBinary64.ts`.
- Approximation: Error below one ulp for every finite angle as documented.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless; no cache.
- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.atan2

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`atan2` forwards y and x to `src/internal/binary64/binary64Operations/atan2Binary64.ts`, returning host-independent atan2 with `Math.atan2` special cases. It owns shared deterministic two-argument arctangent in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: One angle in `[-pi,pi]` is requested; ratio/special-case handling and polynomial atan.
- Shape construction: Inapplicable; scalar math only.
- Spatial queries: Inapplicable; no spatial search used.
- Coupling: Quadrant/sign/zero/infinity special cases couple to the final angle; ratio feeds atan core.
- Numerical decisions: Deterministic binary64 arithmetic in `atan2Binary64.ts`.
- Approximation: Error below two ulps as documented.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless; no cache.
- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.exp

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`exp` forwards an exponent to `src/internal/binary64/binary64Operations/expBinary64.ts`, porting deterministic exponential evaluation for identical host results. It owns shared deterministic exp in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: One exponential value is requested; range split and polynomial scaling.
- Shape construction: Inapplicable; scalar math only.
- Spatial queries: Inapplicable; no spatial search used.
- Coupling: Integer/fraction decomposition couples to scaling and polynomial parts, including overflow/underflow special cases.
- Numerical decisions: Deterministic binary64 arithmetic in `expBinary64.ts`.
- Approximation: Error below one ulp as documented.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless; no cache.
- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.tan

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`tan` forwards an angle to `src/internal/binary64/binary64Operations/tanBinary64.ts`, porting deterministic tangent evaluation with sine/cosine and near-pole handling. It owns shared deterministic tangent in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: One tangent value is requested; range reduction and sine/cosine ratio or near-zero handling.
- Shape construction: Inapplicable; scalar math only.
- Spatial queries: Inapplicable; no spatial search used.
- Coupling: Sine/cosine evaluation and near-pole/zero branches couple to tangent output.
- Numerical decisions: Deterministic binary64 arithmetic in `tanBinary64.ts`.
- Approximation: As accurate as `sin` per documentation (no host tan shortcut).
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless; no cache.
- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.asin

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`asin` forwards a value to `src/internal/binary64/binary64Operations/asinBinary64.ts`, porting deterministic arc-sine with identical host results. It owns shared deterministic asin in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: One angle is requested; symmetry/domain handling with atan/sqrt polynomial core.
- Shape construction: Inapplicable; scalar math only.
- Spatial queries: Inapplicable; no spatial search used.
- Coupling: Domain/sign symmetries couple to reduced argument and final quadrant.
- Numerical decisions: Deterministic binary64 arithmetic in `asinBinary64.ts`.
- Approximation: Error below one ulp as documented.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless; no cache.
- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.acos

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`acos` forwards a value to `src/internal/binary64/binary64Operations/acosBinary64.ts`, porting deterministic arc-cosine with identical host results. It owns shared deterministic acos in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: One angle is requested; symmetry/domain handling with atan/sqrt core.
- Shape construction: Inapplicable; scalar math only.
- Spatial queries: Inapplicable; no spatial search used.
- Coupling: Domain/sign symmetries and endpoint special cases couple to final angle.
- Numerical decisions: Deterministic binary64 arithmetic in `acosBinary64.ts`.
- Approximation: Error below one ulp as documented.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless; no cache.
- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.log

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`log` forwards a value to `src/internal/binary64/binary64Operations/logBinary64.ts`, porting deterministic natural logarithm for identical host results. It owns shared deterministic log in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: One logarithm is requested; exponent/mantissa split and polynomial evaluation.
- Shape construction: Inapplicable; scalar math only.
- Spatial queries: Inapplicable; no spatial search used.
- Coupling: Exponent extraction, reduced mantissa and special values couple to the final logarithm.
- Numerical decisions: Deterministic binary64 arithmetic in `logBinary64.ts`.
- Approximation: Error below one ulp as documented.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless; no cache.
- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.log1p

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`log1p` forwards a value to `src/internal/binary64/binary64Operations/log1pBinary64.ts`, evaluating `log(1+x)` via Kahan's identity without host `Math.log1p`. It owns shared deterministic `log1p` in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: One `log(1+x)` value is requested; Kahan correction avoids loss for tiny x.
- Shape construction: Inapplicable; scalar math only.
- Spatial queries: Inapplicable; no spatial search used.
- Coupling: Special small-x branches and `u=1+x` correction couple through Kahan identity.
- Numerical decisions: Deterministic binary64 arithmetic in `log1pBinary64.ts`.
- Approximation: Host-independent binary64 result following the ported algorithm; no unsupported shortcut.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless; no cache.
- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.hypot

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`hypot` forwards two to four components to `src/internal/binary64/binary64Operations/hypotBinary64.ts`, returning host-independent Euclidean length. It owns shared multi-component hypot in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: One length scalar is requested; magnitude scaling and compensated/square-root evaluation.
- Shape construction: Inapplicable; scalar math only.
- Spatial queries: Inapplicable; no spatial search used.
- Coupling: Component magnitudes couple through scaling and compensated sum; overflow/underflow avoided.
- Numerical decisions: Deterministic binary64 arithmetic in `hypotBinary64.ts`.
- Approximation: Error below three ulps as documented.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless; no cache.
- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.norm

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`norm` forwards an arbitrary-length numeric array to `src/internal/binary64/binary64Operations/normBinary64.ts`, returning Euclidean norm with constant auxiliary storage, direct/scaled hypot for short arrays and compensated squares for long inputs. It owns shared array norm measurement in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: One norm scalar is requested; linear scan with max-scale and compensated sum-of-squares.
- Shape construction: Inapplicable; scalar math only.
- Spatial queries: Inapplicable; no spatial search used.
- Coupling: Component magnitudes couple through scaling/compensated accumulation; short arrays share hypot path.
- Numerical decisions: Deterministic binary64 scaled/compensated arithmetic in `normBinary64.ts`.
- Approximation: High-accuracy host-independent binary64 with bounded error per implementation; no unsupported fit.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless; no cache.
- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.prepareRotationBetween

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`prepareRotationBetween` forwards a source direction to `src/internal/rotation/prepareShortestArcFrom.ts#prepareShortestArcFrom`, returning a reader computing each target's shortest-arc rotation through the same core as `rotationBetween`. It owns shared shortest-arc reader preparation in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: One reusable rotation reader is requested; source normalized/snapshotted once, each target query does constant work.
- Shape construction: Inapplicable; rotation computation only.
- Spatial queries: Inapplicable; no spatial search used.
- Coupling: Snapshot source and target vectors couple through the same shortest-arc core; changing source after preparation does not affect the reader.
- Numerical decisions: Binary64 normalization/shortest-arc arithmetic in `prepareShortestArcFrom.ts`; zero/parallel/antiparallel conventions preserved.
- Approximation: No approximation beyond binary64; source snapshot fixes results.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
The returned reader owns its source snapshot and reuses it across target queries; no global cache.
- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.ISimplexCharge.charge

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`ISimplexCharge.charge` is the work-budget callback contract declared in `src/math/algebra/AutoMovieGeometryMath.ts` and consumed by `minimizeSimplexQuadratic` (`src/internal/optimization/minimizeSimplexQuadratic.ts`). It admits or refuses upcoming work with earlier charges already spent, returning a result or undefined. It owns budget admission in the shared simplex contract and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: Only the caller's budget decision for a work amount is requested from the callback; the solver passes upcoming work before doing it.
- Shape construction: Inapplicable; callback contract, no shape constructed.
- Spatial queries: Inapplicable; work-budget callback only.
- Coupling: The solver couples charge calls to upcoming work blocks and stops with returned findings when refused; prior charges remain spent.
- Numerical decisions: `work` is a numeric work amount from the solver; the callback owns its budget arithmetic and refusal semantics.
- Approximation: No approximation; budget admission is exact for the solver's declared work steps.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Each solver call uses the caller's charge object for that call; no hidden cache is held by the interface, and earlier charges remain spent per contract.
- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.ICheckedCrossingProps.f

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`ICheckedCrossingProps.f` is the checked-reading callback contract for `checkedCrossing` in `src/math/algebra/AutoMovieGeometryMath.ts`, consumed by `src/internal/numeric-search/bracketedSearch/searchBracketedCrossing.ts#searchBracketedCrossing`. It returns a reading or an error result for an argument. It owns checked reading in the crossing contract and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: Only one reading result per probed argument is requested from the callback.
- Shape construction: Inapplicable; callback contract, no shape constructed.
- Spatial queries: Inapplicable; one-dimensional search reading callback.
- Coupling: Search probes couple readings/errors into bracket updates in probe order and stop at the first refusal.
- Numerical decisions: Reading values are binary64 results from the caller; search arithmetic is binary64 in `searchBracketedCrossing`.
- Approximation: No approximation imposed by the callback contract; errors propagate as findings.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
The callback is supplied per search and not retained; no hidden cache exists in the contract.
- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.IBracketedCrossingProps.f

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`IBracketedCrossingProps.f` is the continuous-reading callback contract for `bracketedCrossing` in `src/math/algebra/AutoMovieGeometryMath.ts`, consumed by `src/internal/numeric-search/bracketedSearch.ts#bracketedCrossing`. It returns the reading less its threshold at an argument. It owns reading evaluation in the bracketed-crossing contract and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: Only the scalar reading at a probed argument is requested from the callback.
- Shape construction: Inapplicable; callback contract, no shape constructed.
- Spatial queries: Inapplicable; one-dimensional search callback.
- Coupling: Readings couple with `past` and bracket orientation to narrow the crossing.
- Numerical decisions: Reading values are binary64 results; bracket/tolerance arithmetic is binary64 in `bracketedSearch`.
- Approximation: Crossing search stops at tolerance; callback supplies exact-at-argument readings as defined by caller.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
The callback is supplied per search and not retained; no hidden cache exists in the contract.
- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.IBracketedCrossingProps.past

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`IBracketedCrossingProps.past` is the threshold-side predicate contract for `bracketedCrossing` in `src/math/algebra/AutoMovieGeometryMath.ts`, consumed by `src/internal/numeric-search/bracketedSearch.ts#bracketedCrossing`. It tells whether a reading lies past the threshold. It owns threshold classification in the bracketed-crossing contract and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: Only a Boolean side classification is requested per reading.
- Shape construction: Inapplicable; callback contract, no shape constructed.
- Spatial queries: Inapplicable; one-dimensional search predicate.
- Coupling: `past` outcomes couple with low/high endpoint readings to choose bracket half updates.
- Numerical decisions: Predicate receives binary64 reading from the search; its comparison semantics are caller-owned.
- Approximation: No approximation imposed by the predicate contract; bracket tolerance governs search stopping.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
The predicate is supplied per search and not retained; no hidden cache exists in the contract.
- satisfied: true
