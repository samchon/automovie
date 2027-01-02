# src/geometry/curve/AutoMovieGeometryCurve.ts#AutoMovieGeometryCurve.admitContourEvents64

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`admitContourEvents64` forwards the contour loft input to `src/internal/curve/engineCurve/admitContourEvents64.ts#admitContourEvents64` (with bracket admission in `admitContourBrackets64.ts`), returning copied events with per-event local reasons or a global bracket refusal. It owns shared contour-event admission in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: The caller requests event admission records; work scans declared intervals/events once and collects all local reasons.
- Shape construction: No geometry is built; input events are copied into new records while invalid terminals, coordinates, incidence and duplicate names stay local reasons.
- Spatial queries: Inapplicable; no spatial search.
- Coupling: A missing/reversed saved bracket refuses the whole call because events cannot be located; within a valid bracket each event's admission is coupled to declared terminal triples, integer loop ordinals and duplicate-name incidence.
- Numerical decisions: Finite coordinate and integer ordinal checks; no approximate arithmetic.
- Approximation: Exact admission decisions over the supplied records; no approximation.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless; every call allocates fresh event/reason arrays; no retained cache or cross-call state.
- satisfied: true

# src/geometry/curve/AutoMovieGeometryCurve.ts#AutoMovieGeometryCurve.admitContourIntervals64

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`admitContourIntervals64` forwards props to `src/internal/curve/engineCurve/admitContourIntervals64.ts#admitContourIntervals64`, admitting explicit adjacent intervals while retaining independent usable groups. It owns shared interval admission in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: The caller requests the map of admitted intervals; work is proportional to declared intervals and groups.
- Shape construction: No shape is built; only interval records/group declarations are validated.
- Spatial queries: Inapplicable; no spatial search.
- Coupling: Interval admission is coupled per adjacent section pair so an invalid group does not erase independent usable groups, as stated in the helper.
- Numerical decisions: Integer/structure admission over declared indices; no approximate arithmetic.
- Approximation: Exact admission; no approximation.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless; returned map is freshly built per call with no retained cache.
- satisfied: true

# src/geometry/curve/AutoMovieGeometryCurve.ts#AutoMovieGeometryCurve.assertCurve64

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`assertCurve64` forwards the primitive curve to `src/internal/curve/engineCurve/assertCurve64.ts#assertCurve64` (`assertBernstein64.ts`, `assertCurve64Count.ts`), admitting polynomial/rational/hybrid/analytic piece representations and cumulative phase widths. It owns shared curve admission in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: Only validity admission is requested; the check visits every piece's degree, coefficient array and weight once.
- Shape construction: No geometry is built; polynomial/rational coefficients must be dense, finite, whole-degree, and rational weights positive finite; optional control caches must agree with represented quotients.
- Spatial queries: Inapplicable; no spatial search.
- Coupling: Phase widths are coupled cumulatively at each piece step; hybrid axis unit requirement and oval orthonormal/positive-radius requirements are checked against piece type.
- Numerical decisions: Finite checks and cumulative phase-width admission in binary64 per `assertCurve64.ts`; invalid representations throw.
- Approximation: No approximation; admission is a structural/numeric validity check.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless; performs no retained cache; validation is repeated only when called.
- satisfied: true

# src/geometry/curve/AutoMovieGeometryCurve.ts#AutoMovieGeometryCurve.assertCurveBoundary64

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`assertCurveBoundary64` forwards a named boundary to `src/internal/curve/engineCurve/assertCurveBoundary64.ts#assertCurveBoundary64`, checking section naming, one-turn phase-sum closure and longitudinal derivative span counts/finiteness. It owns shared curve-boundary admission in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: Only admission of a supplied boundary is requested; every section span and derivative span is checked once.
- Shape construction: No geometry built; the check verifies the boundary's closed section name equals the boundary ID, phase widths sum to exactly one turn, and `fullJ` has one four-control span per section span in millimetres per longitudinal millimetre.
- Spatial queries: Inapplicable; no spatial search.
- Coupling: Section spans and longitudinal derivative spans are coupled by count/order; axis and derivative vectors must have three finite components.
- Numerical decisions: Exact sum check for one turn and finite component checks; invalid boundaries throw.
- Approximation: Exact structural and numeric admission; no approximation.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless; no retained cache or prepared state.
- satisfied: true

# src/geometry/curve/AutoMovieGeometryCurve.ts#AutoMovieGeometryCurve.bicubicAtlasPlan64

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`bicubicAtlasPlan64` forwards the atlas input and `SIDES` to `src/internal/curve/engineCurve/bicubicAtlasPlan64.ts#bicubicAtlasPlan64`, returning prepared boundary data and per-patch adaptive plans under a shared cell budget. It owns shared bicubic-atlas planning in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: The caller requests plans and diagnostics for the atlas; work visits each input patch/authority once and shares the global cell budget.
- Shape construction: No faces emitted yet; the planner estimates per-patch cell needs and records omitted/unresolved cells with diagnostics rather than silently dropping them, validating policy and registry IDs first.
- Spatial queries: Inapplicable; the planning tree is patch/cell-local, not a spatial query structure.
- Coupling: Registry/boundary declarations, policy limits (minima one cell, three chunk, first vertex index default zero) and error estimates are coupled per patch; unrepresentable estimates leave an empty local plan.
- Numerical decisions: Binary64 positive-tolerance and safe-integer admission in `bicubicAtlasPlan64.ts`; nonfinite estimates are reported as local diagnostics.
- Approximation: Error estimates are rounded upward for cell decisions; coarse policy retention is explicit and marked for approximation qualification by downstream emission; no hidden fit.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
The returned plan result is prepared once per invocation and shared with registry/emission calls; the function itself retains no global or hidden cache, and `prepared` is an explicit argument to later stages.
- satisfied: true

# src/geometry/curve/AutoMovieGeometryCurve.ts#AutoMovieGeometryCurve.bicubicAtlasRegistry64

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`bicubicAtlasRegistry64` forwards the atlas input and prepared plan to `src/internal/curve/engineCurve/bicubicAtlasRegistry64.ts#bicubicAtlasRegistry64`, registering exact edge phases, incidence, last uses and shared summary counters. It owns shared bicubic-atlas registry construction in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: The caller requests shared edge/occurrence registries and summary totals; work follows retained plans' side occurrences once.
- Shape construction: No mesh is built; edge records and per-patch side occurrences are collected from retained cells, with canonical phase keys preserving exact equality identity.
- Spatial queries: Inapplicable; map/set registry construction rather than spatial pruning.
- Coupling: Exact dyadic phase keys, two-sided incidence counts and last-use patch ordinals are coupled per boundary point so overfull incidence and release timing are visible; `comparePhase` orders distinct dyadic keys.
- Numerical decisions: Canonical dyadic phase comparison/distinctness rather than coordinate equality; counts are exact integers.
- Approximation: No approximation; registry records exact retained incidences and omissions from planning.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
The returned registry is a prepared per-invocation object explicitly passed into emission; no global/hidden cache is used, and registry entries hold shared mutable maps intended to be updated by emission while the plan remains immutable.
- satisfied: true

# src/geometry/curve/AutoMovieGeometryCurve.ts#AutoMovieGeometryCurve.bicubicAtlasVertex64

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`bicubicAtlasVertex64` forwards the input, prepared plan, registry, patch index/record, phase maps, local map, cursor, chunk reader and jet to `src/internal/curve/engineCurve/bicubicAtlasVertex64.ts#bicubicAtlasVertex64`, returning a sample-to-vertex callback for patch emission. It owns shared atlas vertex allocation in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: The caller requests one vertex allocator callback; each sample maps to a vertex, reusing existing entries in `local`/phase maps when identity matches.
- Shape construction: Vertex creation is tied to the shared prepared boundary/registry and current generator chunk (`currentChunk`), so positions/normal fans are allocated only for the emitted sample identity.
- Spatial queries: Inapplicable; map identity lookup rather than spatial pruning.
- Coupling: Vertex identity (position and normal-fan keys), phase maps and chunk cursor are coupled through the registry and local map; distinct normal fans can share position identity without sharing render index.
- Numerical decisions: Sample normals/positions come from the admitted jet/callbacks; allocation tracks vertex counts without approximating coordinates.
- Approximation: No approximation; vertex records copy the supplied sample/jet values; no hidden simplification.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
The allocator reuses the passed `local` and `phaseMaps` registries for one atlas emission and reads the live generator chunk lazily per allocation; no global cache exists.
- satisfied: true

# src/geometry/curve/AutoMovieGeometryCurve.ts#AutoMovieGeometryCurve.compileNormalizedPhases64

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`compileNormalizedPhases64` forwards widths and count to `src/internal/curve/engineCurve/compileNormalizedPhases64.ts#compileNormalizedPhases64`, producing a positive normalized cumulative phase chart without changing coefficients. It owns shared phase-chart compilation in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: The caller requests cumulative phase boundaries for `count` pieces; one linear prefix sum over widths.
- Shape construction: Inapplicable; scalar phase coordinates are constructed, not geometric shapes.
- Spatial queries: Inapplicable; no spatial search.
- Coupling: Cumulative sums are coupled so interior boundaries are representably increasing and only the final endpoint absorbs declared binary64 summation roundoff.
- Numerical decisions: Binary64 prefix accumulation with the stated final-endpoint rounding allowance; invalid counts/widths reject.
- Approximation: Phase sums use binary64 rounding with the documented endpoint allowance; no hidden geometric fit.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless; fresh phase array per call, no cache.
- satisfied: true

# src/geometry/curve/AutoMovieGeometryCurve.ts#AutoMovieGeometryCurve.computeContourNormals64

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`computeContourNormals64` forwards vertices and triangles to `src/internal/curve/engineCurve/computeContourNormals64.ts#computeContourNormals64`, accumulating face area vectors and normalizing each vertex once. It owns shared contour normal computation in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: The caller requests vertex normal scalars; work visits each triangle/vertex incidence once.
- Shape construction: Face area vectors come from the supplied vertices/triangles; nearly cancelling vertex sums fall back to exact summing, and only an exactly zero sum gives a zero normal.
- Spatial queries: Inapplicable; no spatial search.
- Coupling: Each triangle's area vector is coupled into its three vertex accumulators, and per-vertex normalization occurs after accumulation.
- Numerical decisions: Binary64 accumulation with exact fallback for near cancellation per `computeContourNormals64.ts`; zero normals only for exact zero.
- Approximation: No approximation; the area-weighted normal direction is computed from exact-oriented sums.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless; allocates local accumulators for one call, no cache.
- satisfied: true

# src/geometry/curve/AutoMovieGeometryCurve.ts#AutoMovieGeometryCurve.evaluateBernstein64

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`evaluateBernstein64` forwards a piece and local `t` to `src/internal/curve/engineCurve/evaluateBernstein64.ts#evaluateBernstein64`, returning position and local derivative triples. It owns shared piece evaluation in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: One position and derivative triple are requested at `t`; evaluation follows the declared polynomial/rational/hybrid degree.
- Shape construction: The piece is evaluated from its complete generating coefficients without constructing new shapes; rational pieces divide by the positive denominator polynomial, hybrid pieces use separate axis degrees.
- Spatial queries: Inapplicable; direct curve evaluation.
- Coupling: Position and derivative are coupled through the same coefficient basis and denominator derivative; cache agreement is checked when supplied.
- Numerical decisions: Binary64 Bernstein evaluation in `evaluateBernstein64.ts`, throwing on invalid coefficients/domain, inconsistent cache or unrepresentable arithmetic.
- Approximation: No approximation; exact algebraic evaluation of the supplied representation before rounding.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless single evaluation; repeated callers use `prepareBernstein64` for shared preparation. No hidden cache on inputs.
- satisfied: true

# src/geometry/curve/AutoMovieGeometryCurve.ts#AutoMovieGeometryCurve.prepareBernstein64

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`prepareBernstein64` forwards a piece to `src/internal/curve/engineCurve/prepareBernstein64.ts#prepareBernstein64`, returning a reader for repeated evaluation on `[0,1]`. It owns shared piece preparation in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: The caller requests one prepared reader; coefficients are admitted and copied once during preparation.
- Shape construction: The reader evaluates the owned copy of the declared polynomial/rational/hybrid piece; no sampling/fit is used.
- Spatial queries: Inapplicable; direct evaluation per read.
- Coupling: Preparation couples coefficient admission, own-data snapshotting and derivative basis precomputation so later reads reject out-of-domain or unrepresentable arithmetic.
- Numerical decisions: Binary64 evaluation matching `evaluateBernstein64`; invalid pieces throw during preparation, out-of-domain/unrepresentable reads throw per read.
- Approximation: No approximation; reads evaluate the algebraic representation.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
The returned closure owns the validated snapshot and reuses it across all reads without rebuilding; state is explicit in the reader, no global or input-attached cache.
- satisfied: true

# src/geometry/curve/AutoMovieGeometryCurve.ts#AutoMovieGeometryCurve.evaluateCurve64

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`evaluateCurve64` forwards a millimetre curve and phase parameter to `src/internal/curve/engineCurve/evaluateCurve64.ts#evaluateCurve64` (`evaluateCurvePhase64.ts`), returning point and phase tangent. It owns shared curve evaluation in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: One point and tangent are requested; phase lookup selects one piece, then evaluates it.
- Shape construction: The curve's declared piece representation (polynomial, rational, hybrid, analytic oval) is evaluated directly; interior seams select the following piece and the final endpoint selects last-local-1.
- Spatial queries: Inapplicable; phase interval lookup over declared widths.
- Coupling: Phase chart conversion couples the parameter to the selected piece's local `t` and to the phase derivative scale in the returned tangent.
- Numerical decisions: Binary64 piece evaluation and phase mapping in `evaluateCurve64.ts`; invalid inputs or unrepresentable point/tangent throw.
- Approximation: No approximation; analytic oval and polynomial pieces are evaluated from their generating laws.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless single evaluation; repeated callers use `prepareCurve64`. No hidden cache.
- satisfied: true

# src/geometry/curve/AutoMovieGeometryCurve.ts#AutoMovieGeometryCurve.prepareCurve64

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`prepareCurve64` forwards a curve to `src/internal/curve/engineCurve/prepareCurve64.ts#prepareCurve64`, returning a reader for repeated point and tangent reads. It owns shared curve preparation in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: The caller requests a prepared reader; admission and phase/piece snapshot occur once.
- Shape construction: No new geometry is fitted; the reader evaluates the owned declared pieces/analytic oval using the same seam rules as `evaluateCurve64`.
- Spatial queries: Inapplicable; phase lookup uses prepared widths.
- Coupling: Preparation couples curve admission with owned coefficient snapshot and phase chart so repeated reads select pieces consistently.
- Numerical decisions: Binary64 evaluation; invalid curves throw on preparation, out-of-chart/unrepresentable reads throw per read.
- Approximation: No approximation; algebraic/analytic evaluation.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
The returned closure retains the admitted curve snapshot and phase table for reuse across reads without rebuilding; no global/hidden cache exists.
- satisfied: true

# src/geometry/curve/AutoMovieGeometryCurve.ts#AutoMovieGeometryCurve.evaluateHermiteGregory64

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`evaluateHermiteGregory64` forwards four boundary functions and `(u,v)` to `src/internal/curve/engineCurve/evaluateHermiteGregory64.ts#evaluateHermiteGregory64`, evaluating a rational Hermite transfinite chart with distance-weighted Gregory twists. It owns shared transfinite-chart evaluation in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: Position and analytic first partials at one `(u,v)` are requested; evaluation combines four boundary functions once.
- Shape construction: The transfinite interpolant is built from boundary positions/tangents/cross-derivatives with corner compatibility checks and Gregory twist reconciliation; it is rational, not a bicubic, and has removable corner limits.
- Spatial queries: Inapplicable; direct chart evaluation.
- Coupling: Boundary edge values, corner derivatiives and mixed-derivative reconciliation are coupled so compatible corners are respected while differing mixed twists are smoothly reconciled; incompatible corners throw.
- Numerical decisions: Binary64 rational evaluation with removable-limit handling per `evaluateHermiteGregory64.ts`.
- Approximation: No approximation; the rational transfinite field is evaluated as defined, including its distance-weighted twist rule.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless per evaluation; boundary data are borrowed as supplied with no hidden cache.
- satisfied: true

# src/geometry/curve/AutoMovieGeometryCurve.ts#AutoMovieGeometryCurve.evaluateImplicitProjection64

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`evaluateImplicitProjection64` forwards projection props to `src/internal/curve/engineCurve/evaluateImplicitProjection64.ts#evaluateImplicitProjection64`, moving a point along a fixed direction onto the nearest implicit-level crossing and propagating derivatives. It owns shared implicit projection in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: The caller requests the moved point/jets plus failure diagnostics; the search probes the implicit field on either side within `maxDistanceMm`.
- Shape construction: No mesh is built; ray probes evaluate the caller's field and its gradients/Hessians analytically, propagating first/second parameter derivatives.
- Spatial queries: Inapplicable to a single ray; searches are bracketed along the ray with resolution derived from `maxDistanceMm` and coordinate rounding, and failures include sixteen-interval samples.
- Coupling: Search distance, field curvature bound (supplied or estimated from Hessian) and derivative propagation are coupled; without `maxCurvature` the result marks `proven: false` rather than claiming certification.
- Numerical decisions: Binary64 ray search with `noise` bound derived from field evaluation/gradient rounding and resolution clamping; exact-touch ambiguity is documented and reported honestly.
- Approximation: The estimated-curvature path explicitly returns `proven: false`; supplied-curvature path bounds the search, and failures include ray samples rather than an unsupported success.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
The field probes at offsets are cached in a local `Map` for the duration of the single call (`fieldAt`) so repeated searches/results share one reading; no cache survives the call or attaches to inputs.
- satisfied: true

# src/geometry/curve/AutoMovieGeometryCurve.ts#AutoMovieGeometryCurve.generateContourLoft64

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`generateContourLoft64` forwards a contour loft and sink to `src/internal/curve/engineCurve/generateContourLoft64.ts#generateContourLoft64`, generating indexed loft strips with fixed-seam tiling and retained diagnostics. It owns shared contour-loft generation in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: The caller requests emitted retained faces/diagnostics; emitter work visits declared intervals and critical incidences once.
- Shape construction: Loft strips use explicit interval groups, critical incidence and fixed-seam tiling; unsupported groups stay local and section brackets are required around critical events.
- Spatial queries: Inapplicable; the strip search follows declared loop order rather than a spatial query tree.
- Coupling: Interval groups, critical brackets and source loop ordinals are coupled to emitted faces; retained faces are emitted in source order and converted millimetres to metres once.
- Numerical decisions: Binary64 contour-face/loop calculations in the engine modules; diagnostics are retained rather than masking failures.
- Approximation: No approximation of geometry; fixed-seam tiling is exact for the declared strip and does not claim global embedding/optimality, which are outside the requested result.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless per call; source data are borrowed during emission and diagnostics/faces are produced without global caches.
- satisfied: true

# src/geometry/curve/AutoMovieGeometryCurve.ts#AutoMovieGeometryCurve.generateSupportCurve64

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`generateSupportCurve64` forwards harmonic support props to `src/internal/curve/engineCurve/generateSupportCurve64.ts#generateSupportCurve64`, building a closed planar Bezier curve from a convex Fourier support function with chosen angular spans. It owns shared support-curve construction in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: The caller requests a closed Bezier approximation plus analytic perimeter/qualification metadata for the stated span count or distance target.
- Shape construction: The curve is formed from support values and derivatives (`h * normal + h' * tangent`) with positive `h + h''` curvature; the helper chooses the fewest angular spans meeting the stated distance bound and forces phase widths to sum to one turn.
- Spatial queries: Inapplicable; support function is evaluated analytically.
- Coupling: Harmonic coefficients, angular support widths and radius/Hermite remainder estimates are coupled to the span selection; invalid harmonics, unresolved curvature or overflow reject.
- Numerical decisions: Finite binary64 estimates qualify the polynomial remainder and radius; a distance below control rounding rejects rather than claiming qualification.
- Approximation: Approximation is explicit through the support-function polynomial; the stated distance qualification is checked against finite bound estimates, with rejection when the requested bound cannot be met.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless per call; generated controls and metadata are new per request with no hidden cache.
- satisfied: true

# src/geometry/curve/AutoMovieGeometryCurve.ts#AutoMovieGeometryCurve.measureContourFace64

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`measureContourFace64` forwards three vertices to `src/internal/curve/engineCurve/measureContourFace64.ts#measureContourFace64`, measuring doubled face area in square millimetres and at published mesh coordinates in square metres, exactly zero only when corners are collinear. It owns shared contour-face area measurement in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: Two signed doubled-area values are requested (millimetre and metre coordinates).
- Shape construction: Inapplicable; no shape built, only exact-oriented cross-product area from three corners.
- Spatial queries: Inapplicable; fixed three-point computation.
- Coupling: Both unit outputs are coupled from the same triangle determinant and exact zero criterion.
- Numerical decisions: Delta/triangle area computation with binary64/exact handling in `measureContourFace64.ts`; zero exactly when collinear.
- Approximation: No approximation beyond scaling between millimetre and metre coordinates; zero decision is exact.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless; constant work per call, no cache.
- satisfied: true

# src/geometry/curve/AutoMovieGeometryCurve.ts#AutoMovieGeometryCurve.measureCubicCurveLength64

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`measureCubicCurveLength64` forwards a cubic curve, deviation and optional observer to `src/internal/curve/engineCurve/measureCubicCurveLength64.ts#measureCubicCurveLength64` (`integrateCubicSpeed64.ts`, `integrateVanishingSpeed64.ts`), integrating speed with adaptive Gauss-Legendre and returning a length plus upper error bound. It owns shared cubic arc-length measurement in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: The caller requests length and an error bound within `deviationMm`; each span integrates local speed at eight interior Gauss-Legendre nodes and halves parts until the error fits.
- Shape construction: Inapplicable; measures an existing cubic's speed law rather than building new shapes.
- Spatial queries: Inapplicable; one-dimensional adaptive quadrature.
- Coupling: Speed evaluation, rounding error and subdivision depth are coupled so the returned difference upper-bounds length error; overflow or nonpositive deviation rejects.
- Numerical decisions: Binary64 speed quadrature with outward error accounting in `measureCubicCurveLength64.ts`; optional work observer is charged before each part and cannot alter the answer.
- Approximation: The quadrature error is explicitly bounded and returned as a certified upper bound within the requested deviation; no hidden approximation.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless; the optional observer receives charge callbacks only for this measurement and is not retained; no cache between calls.
- satisfied: true

# src/geometry/curve/AutoMovieGeometryCurve.ts#AutoMovieGeometryCurve.measureCurveLength64

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`measureCurveLength64` forwards pieces and deviation to `src/internal/curve/engineCurve/measureCurveLength64.ts#measureCurveLength64`, exposing overloads for checked and unchecked derivative readers; it returns a finer length and remaining difference or the first failed sample's findings. It owns shared sampled curve-length measurement in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: The caller requests length plus error information within `deviationMm`; the operation evaluates derivative readers on increasing finite charts and applies bounds or estimated bounds.
- Shape construction: Inapplicable; length is integrated from caller derivatives/speed bounds, not from constructed shapes.
- Spatial queries: Inapplicable; one-dimensional quadrature over declared piece charts.
- Coupling: Derivative reads, supplied speed bounds and quadrature step refinement are coupled; checked mode propagates the first refused derivative reading, and absent bounds leave the target undecided as documented.
- Numerical decisions: Binary64 adaptive quadrature and error bound in `measureCurveLength64.ts`; checked mode returns `IAutoMovieResult` findings rather than throwing.
- Approximation: Explicit length bound and remaining difference; without speed bounds the result notes the target may be undecided rather than certifying false precision.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless; derivative readers are caller-owned and invoked per probe; no cached quadrature data between calls.
- satisfied: true

# src/geometry/curve/AutoMovieGeometryCurve.ts#AutoMovieGeometryCurve.nearestContourIntervals64

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`nearestContourIntervals64` forwards section loops to `src/internal/curve/engineCurve/nearestContourIntervals64.ts#nearestContourIntervals64`, guessing continuation between adjacent sections as contour-loft intervals. It owns shared interval guessing in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: The caller requests interval guesses for supplied loops; work compares loop distances/order across adjacent sections.
- Shape construction: Inapplicable; no geometry is constructed, only interval mapping guesses.
- Spatial queries: The helper uses centered loop distance comparisons rather than a full spatial tree because it returns guesses the caller may correct.
- Coupling: Adjacent section loops are coupled to establish one-to-one or branching interval candidates while preserving caller readability.
- Numerical decisions: Binary64 distance comparisons in `nearestContourIntervals64.ts`.
- Approximation: The result is explicitly a guess; the caller owns and may correct it before lofting, as documented.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless; returns new interval records per call, no retained cache.
- satisfied: true

# src/geometry/curve/AutoMovieGeometryCurve.ts#AutoMovieGeometryCurve.planContourSlabs64

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`planContourSlabs64` forwards props to `src/internal/curve/engineCurve/planContourSlabs64.ts#planContourSlabs64`, planning contour slabs from declared incidence with exact event brackets and local loop ordinals. It owns shared contour-slab planning in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: The caller requests slab plans; work processes declared intervals/groups and keeps independent valid groups.
- Shape construction: No faces emitted yet; planning derives local partitions from declared incidence and event brackets, diagnosing missing/conflicting partitions as gaps.
- Spatial queries: Inapplicable; loop/order planning rather than spatial indexing.
- Coupling: Event brackets, loop ordinals and group declarations are coupled per slab; invalid partitions stay local so valid groups survive without rematching.
- Numerical decisions: Exact ordinal/bracket checks over supplied data; no approximate geometry decisions.
- Approximation: No approximation; unsupported sector order, handles, critical clusters and injectivity are explicitly outside the plan and diagnosed as gaps rather than guessed.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless per call; returns new slab plans without global or hidden caches.
- satisfied: true

# src/geometry/curve/AutoMovieGeometryCurve.ts#AutoMovieGeometryCurve.planContourWalks64

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`planContourWalks64` forwards owner/identity/insertion callbacks to `src/internal/curve/engineCurve/planContourWalks64.ts#planContourWalks64`, returning a two-phase plan whose `prepare` and `resolve` share prepared walks. It owns shared contour-walk planning in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: The caller requests a plan object; preparation joins selected rings once and resolution expands walks once through later source knots.
- Shape construction: Walks are built by joining ring point arrays with source-authoritative insertion callbacks; polygon-chord slit parameters are chosen once and never reweld separate sheets by coordinate.
- Spatial queries: Inapplicable; the plan uses path-tree lookup and ring membership rather than spatial search.
- Coupling: Preparation and resolution are coupled by the plan's blocking rule (prepare first, resolve closes preparation); shared refinements expand prepared walks without reslicing.
- Numerical decisions: No new numerical solve; insertion parameters and source points come from the caller's callbacks.
- Approximation: No approximation; returned walks contain exact source points plus callback-inserted points.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
The returned plan retains prepared walks and expanded arrays across `resolve` calls and reuses them without recomputation; state is explicit in the plan and scoped to one call chain, with no global/hidden cache.
- satisfied: true

# src/geometry/curve/AutoMovieGeometryCurve.ts#AutoMovieGeometryCurve.planLocalHermite64

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`planLocalHermite64` forwards stream input to `src/internal/curve/engineCurve/planLocalHermite64.ts#planLocalHermite64`, preparing a physical-station Hermite field and its bounded interval planner. It owns shared local-Hermite planning in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: The caller requests a prepared field and lazy interval planner; station/path admission and derivative weights are computed once.
- Shape construction: Field controls follow the declared station Hermite construction; plans compute intervals on demand with upward-rounded error bounds and retain omitted outcomes as diagnostics.
- Spatial queries: Inapplicable; parametric planning rather than spatial index construction.
- Coupling: Station spacing, phases, path correspondence and cell budget are coupled in field/plan admission; unrepresentable derivative estimates or exhausted cell budget explain missing retained leaves.
- Numerical decisions: Binary64 error estimation is rounded upward; invalid input or unsupported limits throw.
- Approximation: Intervals are accepted only under the rounded-up error bounds against the tolerance; exhausted budgets leave no leaves with explicit reasons rather than inaccurate geometry.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
The prepared field owns its station spacings, phases and controls for reuse across plan reads; interval plans cache nothing global and compute one interval on demand. No hidden cache exists.
- satisfied: true

# src/geometry/curve/AutoMovieGeometryCurve.ts#AutoMovieGeometryCurve.prepareBicubicAtlasBoundary64

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`prepareBicubicAtlasBoundary64` forwards atlas input and sides to `src/internal/curve/engineCurve/prepareBicubicAtlasBoundary64.ts#prepareBicubicAtlasBoundary64`, preparing canonical curves, coefficient identities and per-side bindings. It owns shared atlas-boundary preparation in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: The caller requests boundary authority/control bindings and canonical curves; each declared side/patch is processed once.
- Shape construction: Boundary sides construct canonical cubic restrictions from declared control IDs and canonical interval bindings; equivalent nets sharing IDs are shared while conflicting independent assignments omit only incident patches with diagnostics.
- Spatial queries: Inapplicable; canonical boundary ownership rather than spatial indexing.
- Coupling: Control-ID sharing, binding endpoints (distinct finite values in [0,1]), and exact position validation are coupled; exact positions validate but never create identities.
- Numerical decisions: Finite endpoint/control checks and exact dyadic phase identities per canonical boundary helpers; conflicts are diagnosed rather than guessed.
- Approximation: No approximation; boundary curves/control coefficients are exact admitted cubic restrictions; unresolved inter-authority sharing is explicitly left unqualified.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Returned prepared boundary data holds the shared coefficient/authority objects reused by planning/registry/emission; inputs must remain immutable while returned closures are used. State is explicit per invocation, no global cache.
- satisfied: true

# src/geometry/curve/AutoMovieGeometryCurve.ts#AutoMovieGeometryCurve.prepareContourBoundaries64

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`prepareContourBoundaries64` forwards plans, rings, coordinates and callbacks to `src/internal/curve/engineCurve/prepareContourBoundaries64.ts#prepareContourBoundaries64`, refining shared boundaries to a fixed point before slit selection and collecting qualification/observation records. It owns shared contour-boundary preparation in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: The caller requests interaction qualifications and observations for visited groups; refinement repeats until no source restriction changes.
- Shape construction: Shared rings are refined by source restrictions and slit insertions, preserving ring object identity and inherited phase identity; coordinates are never welded.
- Spatial queries: Inapplicable to plan-level preparation; ring refinement uses planar chord interactions through the slit/refinement engines.
- Coupling: Group probability/qualification, slit insertion and shared ring refinements are coupled to a fixed point; a caught arithmetic failure marks the group unqualified while finite geometry remains admissible.
- Numerical decisions: Binary64/geometry interaction diagnostics and tolerance-driven source restriction checks; failed passes update qualification/diagnostics explicitly.
- Approximation: No approximation; unresolved geometric qualification is recorded as diagnostics, not silently accepted as proven.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Shared ring objects and refined knots are reused by every incident slab within the same preparation request; refinement stops when no change occurs. State is local to the call/returned records, with no global cache.
- satisfied: true

# src/geometry/curve/AutoMovieGeometryCurve.ts#AutoMovieGeometryCurve.prepareContourDocument64

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`prepareContourDocument64` forwards loft input to `src/internal/curve/engineCurve/prepareContourDocument64.ts#prepareContourDocument64`, admitting saved events and building the local physical section document. It owns shared contour-document preparation in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: The caller requests a section document and interval-address errors; events/intervals are admitted and grouped once.
- Shape construction: The document stores local physical section records derived from admitted events/curves; no faces or meshes are built.
- Spatial queries: Inapplicable; document assembly rather than spatial search.
- Coupling: Event admission, bracket location and interval-address validation are coupled; only interval-address refusals can accompany a non-null document, other failures return null.
- Numerical decisions: Uses event admission/local physical coordinate checks from the engine modules in binary64.
- Approximation: No approximation; local refusals and interval errors are reported explicitly.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless per call; returned document is newly assembled with no global/hidden cache.
- satisfied: true

# src/geometry/curve/AutoMovieGeometryCurve.ts#AutoMovieGeometryCurve.refineContourInteractions64

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`refineContourInteractions64` forwards rings, selection and callbacks to `src/internal/curve/engineCurve/refineContourInteractions64.ts#refineContourInteractions64`, refining interacting chords from retained Bernstein restrictions before slit ownership freezes. It owns shared chord-interaction refinement in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: The caller requests refined restricted chords and predicate/refinement counts; refinement visits selected restrictions until contact resolves or numeric subdivision exhausts.
- Shape construction: Only contacted curved source restrictions are split, retaining original physical tolerance, parameter interval and endpoint identity; exact dyadic orientation tests detect intersections of represented binary64 chords.
- Spatial queries: A dominant-plane projection is used for the common planar section, with exact dyadic orientation intersection tests instead of a general spatial index.
- Coupling: Planar dominance, tolerance, restriction splitting and endpoint identity are coupled so straight contacts or exhausted bounds remain explicit findings rather than silently remeshed.
- Numerical decisions: Exact dyadic orientation predicates inside the refinement loop; subdivision limits bound the process and report exhaustion.
- Approximation: Chord refinement has a finite tolerance/subdivision bound; exhaustion remains explicit as a finding and does not claim source-curve simplicity or injectivity.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Refines the caller-supplied ring/restriction objects in place (source knots through callbacks) rather than duplicating them; no global cache is retained.
- satisfied: true

# src/geometry/curve/AutoMovieGeometryCurve.ts#AutoMovieGeometryCurve.rootsCubicBernstein64

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`rootsCubicBernstein64` forwards four scalar coefficients to `src/internal/curve/engineCurve/rootsCubicBernstein64.ts#rootsCubicBernstein64`, returning approximate isolated roots on `[0,1]` from critical-point partitioning, a rounding tolerance and bracketed Newton. It owns shared continuous cubic-root estimation in Geometry (used by `packages/physics/src/internal/free-flight/aimBounce.ts` and `preparePatch.ts`, while topological/admission root certification is owned by `AutoMovieGeometryMath.polynomialUnitRoots` via `src/internal/exact-polynomials/polynomialUnitRoots.ts`) and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: The caller requests approximate isolated roots on `[0,1]`; an all-zero polynomial returns immediately, exact power-of-two scaling prevents overflow/underflow without rounding, and a convex-hull sign check (`Math.min(q0, q1, q2, q3) > tolerance || Math.max(q0, q1, q2, q3) < -tolerance`) exits with zero derivative solves and zero de Casteljau evaluations when no root lies within the residual noise bound.
- Shape construction: Inapplicable; only scalar root coordinates are computed, no shape is built.
- Spatial queries: Inapplicable; one-dimensional monotone interval partitioning over at most three subintervals split by at most two interior derivative roots.
- Coupling: Exact power-of-two scaling (`powerOfTwo`), derivative critical points (`src/internal/polynomial-roots/quadraticRoots.ts#quadraticRoots`), de Casteljau evaluation (`src/internal/bernstein-polynomials/evaluateBernsteinScalar.ts#evaluateBernsteinScalar`), analytic Bernstein derivative `rise` (allocated lazily only when a strict sign change occurs), and safeguarded Newton (`src/internal/numeric-search/bracketedSearch/bracketedNewton.ts#bracketedNewton`) are coupled per monotone interval; consecutive cuts within `tolerance` collapse to the minimum-residual cut.
- Numerical decisions: `quadraticRoots` (`src/internal/polynomial-roots/writeQuadraticRoots.ts#writeQuadraticRoots`) resolves near-zero derivative discriminants with exact TwoProduct / `binary64SumProductsSign` predicates; near-zero cubic values use the consumer/construction residual bound `roundingBound(15, q0, q1, q2, q3)` derived from Higham's error bound across the three de Casteljau levels (`5` roundings per `mixCoordinate` level, `15` total), matching the documented binary64 construction-rule contract rather than topological sign certification (which is reserved for topology/contact/admission predicates and served by `AutoMovieGeometryMath.polynomialUnitRoots`).
- Approximation: No surrogate fit replaces the cubic Bernstein polynomial; every evaluation reads the exact rescaled de Casteljau law and analytic Bernstein derivative. On each strict sign-changing monotone bracket, `bracketedNewton` maintains opposite-sign endpoints `(low, high)` and falls back to bisection whenever a Newton step leaves the bracket or fails `2 * moved <= step`, guaranteeing bounded termination either at `|f(t)| <= roundingBound(15, ...)` (after at most one improving polish step) or at adjacent binary64 endpoints (`at <= low || at >= high`) bracketing the exact root.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless; the helper uses local cut/value arrays and no cached derivative state across calls.
- satisfied: true

# src/geometry/curve/AutoMovieGeometryCurve.ts#AutoMovieGeometryCurve.sampleContourRing64

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`sampleContourRing64` forwards a curve and tolerance to `src/internal/curve/engineCurve/sampleContourRing64.ts#sampleContourRing64`, sampling a closed polynomial contour ring while keeping local refusals with the curve name and retained endpoint. It owns shared contour-ring sampling in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: The caller requests sampled knots/period and optional unsupported reason; sampling runs the contour tessellator once on the supplied closed curve.
- Shape construction: Knots come from the generating closed curve within `toleranceMm`; a failed millimetre cubic retains only its dense first endpoint as construction and never re-evaluates failed metadata.
- Spatial queries: Inapplicable; curve sampling rather than spatial pruning.
- Coupling: Curve admission, tolerance and failure retention are coupled so a refusal leaves a name/period/endpoint record without throwing to the caller.
- Numerical decisions: Binary64 contour tessellation in `tessellateContour64`; failures and zero-area boundaries map to explicit `unsupported` messages.
- Approximation: Sampling follows the contour tessellator's tolerance; a failed representation is reported as unresolved rather than fabricating geometry.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless; result arrays are freshly allocated per call; no retained cache.
- satisfied: true

# src/geometry/curve/AutoMovieGeometryCurve.ts#AutoMovieGeometryCurve.splitContourLeaf64

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`splitContourLeaf64` forwards a source leaf, phase and tolerance to `src/internal/curve/engineCurve/splitContourLeaf64.ts#splitContourLeaf64`, splitting at the declared interior phase and repartitioning children under the finite-segment chord bound. It owns shared contour-leaf splitting in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: The caller requests two child leaves; splitting creates children at the Bernstein split point and repartitions under their own chord bounds.
- Shape construction: The shared point is the Bernstein split endpoint, never a proxy chord point; ancestry depth/phase limits are inherited without resetting subdivision, and already-qualified explicit children skip unnecessary adaptive work.
- Spatial queries: Inapplicable; curve restriction splitting.
- Coupling: Parent chord bound, child chord bounds, ancestry depth and phase limits are coupled so a parent's bound is not assumed for a child's different chord.
- Numerical decisions: Binary64 Bernstein split/restriction with the existing tolerance-preserving chamber logic in `splitContourLeaf64.ts`.
- Approximation: Children retain the same finite-segment chord bound qualification; no approximation beyond the declared chord-bound sampling.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless; child leaf records are new per call; source leaf is not cached or mutated beyond documented retained point references.
- satisfied: true

# src/geometry/curve/AutoMovieGeometryCurve.ts#AutoMovieGeometryCurve.tessellateContourLoft64

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`tessellateContourLoft64` forwards loft input to `src/internal/curve/engineCurve/tessellateContourLoft64.ts#tessellateContourLoft64`, materializing the contour kernel into its existing memory result with original ordering and face/corner normal reduction. It owns shared contour-loft tessellation in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: The caller requests the materialized loft result; tessellation processes each retained contour face/source curve once.
- Shape construction: Faces are assembled in source-free/declared ordering, and normals follow the original face/corner reduction without source-normal fallback; emitted indices follow retained contour topology.
- Spatial queries: Inapplicable; indexed contour tessellation rather than spatial querying.
- Coupling: Source-free coefficients, declared incidence and face/corner normal reduction are coupled to preserve ordered output and exact area accounting.
- Numerical decisions: Binary64 contour evaluation/face area/normal calculation in the loft tessellation modules.
- Approximation: No hidden approximation; the contour kernel's declared sampling/face qualification rules govern the output.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless per call; result buffers are newly written into the provided memory result, with no global cache.
- satisfied: true

# src/geometry/curve/AutoMovieGeometryCurve.ts#AutoMovieGeometryCurve.realizeContourLoft64

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`realizeContourLoft64` forwards loft input to `src/internal/curve/engineCurve/realizeContourLoft64.ts#realizeContourLoft64`, realizing a contour loft and retaining independent tiled sections/curves in a result. It owns shared contour-loft realization in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: The caller requests realized loft geometry plus independent retained tiles; realization processes each declared section/curve once.
- Shape construction: Tiled sections and curves are constructed from the loft's retained contour data while preserving source ordering and identity; failures return the result or null with errors as specified.
- Spatial queries: Inapplicable; section-tile assembly rather than spatial pruning.
- Coupling: Retained section/curve tiling is coupled to the same contour realization used for geometry emission so tiles match published output.
- Numerical decisions: Binary64 contour/loft arithmetic in the engine modules.
- Approximation: Uses the contour loft's declared finite geometry representation; unresolved findings are propagated in the result rather than hidden.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless per call; realized geometry and retained tiles are produced for that request only, with no global cache.
- satisfied: true

# src/geometry/curve/AutoMovieGeometryCurve.ts#AutoMovieGeometryCurve.tessellateContourPath64

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`tessellateContourPath64` forwards saved rings/walks input to `src/internal/curve/engineCurve/tessellateContourPath64.ts#tessellateContourPath64`, building indexed strips from saved millimetre rings and their walks. It owns shared contour-path strip tessellation in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: The caller requests indexed strip geometry and diagnostics; each walk advances both rings once, visiting each emitted face once.
- Shape construction: Geometry is published in metres and face areas in square millimetres; faces are omitted only when published corners are collinear or area overflows, all other faces retained with diagnostics; unresolved normals are zero.
- Spatial queries: Inapplicable; ordered ring walk rather than spatial search.
- Coupling: Ring station ordering, XZ winding, walk advancement and face area/collinearity checks are coupled per emitted face; overflow when summing retained areas throws.
- Numerical decisions: Binary64 ring conversion/face area/normal computation in `tessellateContourPath64.ts`; collinearity and overflow checks are explicit.
- Approximation: No approximation; only degenerate/overflowing faces omitted, with diagnostics retained.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless per call; output arrays are freshly allocated, no retained cache.
- satisfied: true

# src/geometry/curve/AutoMovieGeometryCurve.ts#AutoMovieGeometryCurve.tessellateContourStrip64

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`tessellateContourStrip64` forwards two point walks, emit/identity/observe callbacks and solve budget to `src/internal/curve/engineCurve/tessellateContourStrip64.ts#tessellateContourStrip64`, emitting a periodic triangle strip between two area-spanning walks. It owns shared contour-strip tessellation in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: The caller requests emitted triangles via callback plus qualification observations; the fixed-seam search evaluates candidates under the `maxSolves` budget.
- Shape construction: Seams are chosen on the exterior/first knot and candidate triangles minimize total area; identities distinguish doubled-slit sides, and emitted triangles use the caller's callback.
- Spatial queries: Inapplicable; candidate strip states are searched combinatorially with `maxSolves`; no spatial tree.
- Coupling: Seam choice, knot distance, identity separation and solve budget are coupled; exhaustion leaves the minimum-area candidate unqualified and distinguishes limit from geometric impossibility in the observation.
- Numerical decisions: Binary64 triangle areas/path solves in `tessellateContourStrip64.ts`; budget exhaustion reported explicitly.
- Approximation: No geometric simplification beyond candidate selection; unqualified/limited outcomes are observed explicitly, and finite positive-area tiles can remain with diagnostics.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless per call; candidate/state tables are local and no global or hidden cache is retained.
- satisfied: true

# src/geometry/curve/AutoMovieGeometryCurve.ts#AutoMovieGeometryCurve.tessellateParametricAtlas64

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`tessellateParametricAtlas64` forwards atlas props to `src/internal/curve/engineCurve/tessellateParametricAtlas64.ts#tessellateParametricAtlas64`, tessellating a fixed parametric atlas with shared canonical boundary samples and optional paired parameterization callbacks. It owns shared parametric-atlas tessellation in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: The caller requests atlas face output plus diagnostics; lattice counts or deviation bounds determine each direction's sampling and the vertex budget is checked before boundary requests.
- Shape construction: Charts are sampled with shared canonical boundary points; faces are built in bottom/right/top/left order and converted to metres; callback failures omit charts and release partial output/budget; conflicting finite boundary points omit incident charts.
- Spatial queries: Inapplicable; parameter-grid and boundary-sharing structure rather than spatial querying.
- Coupling: Chart sampling bounds (uniform second-partial/point error bounds), boundary phase keys/local addresses and vertex budget are coupled; zero cross products can use an authored finite limiting normal.
- Numerical decisions: Binary64 chart evaluation/error bounds in `tessellateParametricAtlas64.ts`; request minima (one/two cells, three chunk) validated.
- Approximation: Deviation is bounded only when the caller supplies uniform second-partial and point error bounds; without them the contract states chord/twist samples can miss features and the caller retains field approximation. Failures/local omissions are surfaced as diagnostics.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Chart and boundary owner data are kept immutable during the call and shared across incident charts; output buffers are per-call, no global cache.
- satisfied: true

# src/geometry/curve/AutoMovieGeometryCurve.ts#AutoMovieGeometryCurve.triangulateParameterCell64

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`triangulateParameterCell64` forwards a perimeter sample array and coordinate reader to `src/internal/curve/engineCurve/triangulateParameterCell64.ts#triangulateParameterCell64`, triangulating a parameter rectangle using only existing perimeter samples. It owns shared parameter-cell triangulation in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: The caller requests triangles over the supplied perimeter samples; monotone zipper joins bottom/top and splits exterior edges with side samples.
- Shape construction: Triangles use existing samples only, preserving perimeter order, object references and vertical fiber edges between matching u samples; zero-area parameter triangles remain for caller omission.
- Spatial queries: Inapplicable; monotone parameter-space zipper rather than spatial search.
- Coupling: Sample ordering, corner inclusion, monotone side rules and interior edge splitting are coupled so extruded polygon face planes are preserved in exact arithmetic for identical translated curves.
- Numerical decisions: Parameter coordinate comparisons from the supplied `coordinates` callback; no new numeric approximation is invented.
- Approximation: No analytic cell-center point or curve approximation is introduced; inequality of boundary sample sets and arbitrary curved fields provide no normal-error guarantee, which is explicitly caller-owned.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless per call; triangles reference the provided sample objects without copying/welding them; no hidden cache.
- satisfied: true

# src/geometry/curve/AutoMovieGeometryCurve.ts#AutoMovieGeometryCurve.tessellateBicubicAtlas64

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`tessellateBicubicAtlas64` forwards atlas input to `src/internal/curve/engineCurve/tessellateBicubicAtlas64.ts#tessellateBicubicAtlas64` (emission helpers in `engineCurveBicubicAtlasEmit64/emit.ts`), returning a generator of chunks and terminal summary. It owns shared bicubic-atlas tessellation in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: The caller requests streamed chunks and summary; exact Bernstein restrictions refine unit cells under the `Muu/8+Muv/4+Mvv/8` bound and `MaxCells` budget.
- Shape construction: Sixteen-control patches share boundary/corner identities per declared IDs; emitted triangles use appended global indices, optional corner parameters follow emitted order, and zero-area triangles remain counted omissions.
- Spatial queries: Inapplicable; atlas cell/boundary registries rather than spatial query pruning.
- Coupling: Boundary identity sharing, exact dyadic phase requests, cell budgets, normal fans and position owners are coupled through planning/registry/emission; budget exhaustion follows explicit strict-gap or retain-coarse policy.
- Numerical decisions: Second-partial coefficient norm bounds and upward-rounded tolerance arithmetic; dyadic phase keys preserve exact distinctness even when binary64 views coincide.
- Approximation: Taylor bound covers cell interpolation error with upward rounding including corner publication; retained coarse leaves are explicitly marked `approximationQualified=false` and omitted regions keep diagnostics. Source fidelity/orientability are explicitly unproved outside the requested mesh.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Planning and registry are computed once per invocation and shared by emission; chunks stream lazily while inputs must remain immutable during iteration. State is explicit per call, no global cache.
- satisfied: true

# src/geometry/curve/AutoMovieGeometryCurve.ts#AutoMovieGeometryCurve.tessellateLocalHermite64

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`tessellateLocalHermite64` forwards stream input to `src/internal/curve/engineCurve/tessellateLocalHermite64.ts#tessellateLocalHermite64`, streaming a conforming open mesh of the local linear physical Hermite field. It owns shared local-Hermite tessellation in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: The caller requests streamed chunks/summary; exact tensor restrictions refine cells until the Taylor bound satisfies `toleranceMm` or limits/gaps are diagnosed.
- Shape construction: Cells refine from Bernstein second-derivative coefficient norm maxima with the Taylor affine error bound; bottom/top chains zip and exterior hanging edges subdivide using existing samples; shared stations reuse vertex indices/source jets.
- Spatial queries: Inapplicable; parameter-cell refinement rather than spatial querying.
- Coupling: Station Hermite interpolation mode (quadratic C1 vs ruled C0), phase charts, corner normal sides and cell tolerance are coupled; resource/interval failures leave diagnostic gaps while other intervals survive.
- Numerical decisions: Upward-rounded Taylor/control bounds including halving and corner publication rounding; zero-area triangles counted/omitted and unresolved normals zero with diagnostics.
- Approximation: Cell error bound explicitly covers the Hermite field, not source-surface distance/monotonicity/injectivity; limits/unresolved bounds are reported as gaps rather than silently accepted.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
The input field/plan is admitted once and shared across streamed chunks; station vertex/normal data reuse within the iteration. State is per call, with no global/hidden cache.
- satisfied: true
