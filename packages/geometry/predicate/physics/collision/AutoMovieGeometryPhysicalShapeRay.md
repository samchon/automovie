# src/physics/collision/AutoMovieGeometryPhysicalShapeRay.ts#AutoMovieGeometryPhysicalShapeRay.prepare

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`src/internal/physical-shape/ray/preparePhysicalShapeCast.ts` binds a collider and then a body pose. `readRaySpan` clips its line interval to forward travel and reach. It returns the start for an inside ray and transforms the entry normal back to world axes. The public pose and scale cases in `src/physics/collision/AutoMovieGeometryPhysicalShapeRay.test.ts` exercise balls, boxes, capsules and hulls. Their current outcome is unverified.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: `preparePhysicalShapeSpan` selects the analytic primitive, affine capsule or hull planes once. Only a polytope without supplied hull data needs hull extraction. No mass or dynamics are involved.
- Shape construction: Six half spaces describe a box. A capsule uses two spheres and the intervening side. `prepareAffineSpan` puts the endpoint balls and cylinder on an inverse-scaled grid with a shared denominator and needs no tessellation or reciprocal of a radius.
- Spatial queries: `spanPlanes` clips in face order and stops at an empty interval. A polytope with F faces takes at most F binary64 plane tests followed by at most F rational comparisons if an interval remains open. A clear early miss needs only the visited prefix. For example an unambiguous first parallel outside plane needs one room test and zero grid conversions versus F conversions in full exact clipping. Compare with F exact comparisons per probe on the same input. An exact axial translation retains the metre parameter. A general ray keeps its original parameter through clipping and `rayCrossing` compares it to reach divided by direction length before rounding. The ray interval determines the witness. No candidate hierarchy is built.
- Coupling: `prepareRayFrame` subtracts each original frame origin and applies the inverse turns separately. An axis ray with exact translations retains the direct interval filter. The other rays carry rational coordinates through both turns. The affine branch applies the inverse transpose to its normal before normalizing.
- Numerical decisions: `spanSphere` rescales extreme radii and resolves ambiguous chords with `finiteBinary64Grid`, `integerSqrt` and `roundMotionKeyFraction`. The public sub-ulp miss and tangent cases need current exact sign counts. At a distant origin, rounding the projection can consume a radius before the squared-chord test. Near-parallel plane dots can also round a nonzero rate to zero. `spanSphere` includes origin and centre magnitude in its projection error and tests the discriminant on the local input grid. `spanPlanes` encloses room and rate errors before comparing crossings. The exact branch compares rational crossings and keeps the first entering face on equality. Both readers compare doubtful reach before rounding.
- Approximation: A cap and a capsule side can have indistinguishable rounded entries. `spanCapsule` resolves overlapping intervals using a shared travel parameter. A zero half length requires one sphere instead of two spheres and a side. At a parent translation of 2⁶⁰ metres, composing a one-metre child offset before subtracting the ray origin can lose that offset. Rounding the entry before computing the point can likewise move a unit sphere hit to its centre. Preserve both frame origins and reconstruct the point from the unrounded interval. The interval, coordinate transforms and final surface residuals need independent controls.

Compare distance, point and normal against independent intersections, including inclusive reach and a ray along a box face in `src/internal/physical-shape/ray/preparePhysicalShapeCast.test.ts`. No current suite or review confirms the changes.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The cast snapshots the local transform before a later pose can read it. `prepareRayFrame` binds both transforms once per pose. The public hull and affine edit cases expect retained and fresh casts to diverge during edits and agree after undo. `prepareAffineSpan` stores the scaled axis and weights once. No caller-owned plane, dimension or transform is reread during a probe. Independent observation of these counts remains pending.

- satisfied: false

# src/physics/collision/AutoMovieGeometryPhysicalShapeRay.ts#AutoMovieGeometryPhysicalShapeRay.ISurface.read

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`src/internal/physical-shape/ray/preparePhysicalShapeSurface.ts` reads the last point on the outward half-line by taking the most negative entry on the reverse line. A miss returns undefined. The public case in `src/physics/collision/AutoMovieGeometryPhysicalShapeRay.test.ts` compares the winning shape, point and normal across scales. The grazing and tie cases have no current result.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: The sweep retains only a winning span and local normal. A miss places no point. A hit now places one point and rotates one result normal even if all N candidates improve the distance.
- Shape construction: Prepared planes and quadratics supply the intervals. No shape is reconstructed during a read.
- Spatial queries: All N admitted shapes receive one initial span probe each, with at most one more per unrefined candidate involved in an uncertain comparison. The previous winner retains its exact root after the first tie. There are no tree visits or pruning assumptions. Strict improvement leaves equal distances in declaration order. `preparePhysicalShapeSurface.test.ts` counts origin reads on misses at 8 and 16 spans and checks a tangent winner.
- Coupling: One normalized outward direction and its reverse serve all transforms. Only the final shape's rotation is needed to return the normal.
- Numerical decisions: Nonpositive inward entry includes a tangent at the query origin. A positive entry lies behind the requested ray. A farther surface can have the same rounded entry as an earlier, nearer surface. When the intervals overlap, `preparePhysicalShapeSurface` refines each unresolved contender on its existing local line. `compareSeparationGaps` compares the rational plane parameters or signed square roots from the sphere and capsule equations. A proven equality keeps the first declaration. The original pose operations still need an independent transform control.
- Approximation: When the ray starts far from a small primitive the rounded distance need not distinguish opposite surfaces. Recover each coordinate from the signed crossing before rounding the point. Compare independent surface residuals and normal directions at tiny and huge scales.

Compare with a full set of independently placed candidates on the same inputs. A succession of N improving hits with disjoint bounds formerly transformed N points and N normals. The new reader retains the winning local line and transforms just the last point and normal. The new bound of one pair and result parity remain unverified.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The closure uses the accepted spans from `prepareSurface`. It stores no previous winner, so a change of direction cannot bias a tie. `src/internal/physical-shape/ray/preparePhysicalShapeSurface.test.ts` includes reverse and tangent reads. The reverse ray now passes an inclusive upper limit of zero to sphere and polytope spans. This prevents a positive entry rounded to zero from becoming an outward hit. The public retained hull case counts preparation across edits. Fresh parity and zero additional builds need current execution.

- satisfied: false

# src/physics/collision/AutoMovieGeometryPhysicalShapeRay.ts#AutoMovieGeometryPhysicalShapeRay.prepareSurface

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`src/internal/physical-shape/ray/preparePhysicalShapeSurface.ts` prepares the body's own colliders. It preserves ordered refusals in `without`, throws a named range error if every supplied member fails, and admits an empty body. The public mixed, empty and all-degenerate cases in `src/physics/collision/AutoMovieGeometryPhysicalShapeRay.test.ts` await a current run.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Ordinary point hulls share one hull between admission and interval preparation. For an affine capsule the exact ellipsoid radii determine volume. It now needs zero enclosing hull builds versus one for the former admission path.
- Shape construction: `preparePhysicalShapeSpan(shape, true)` reads positive dimensions, nonnegative capsule half length or nonempty polytope faces. The prepared surface is a list of local interval readers. No merged mesh or mass aggregation is needed.
- Spatial queries: Each admitted shape prepares one frame and one line reader. A failed volume check produces no span. Ties retain the first declaration.
- Coupling: The identity body pose leaves the shape transform in body coordinates. Admission and span selection must agree about the exact solid, particularly for an affine capsule represented by a bounding polytope.
- Numerical decisions: The radii decision precedes inverse scaling. `RangeError` identifies an unavailable member and other errors propagate. The all-invalid error must preserve all names and reasons.
- Approximation: No fitted boundary replaces an affine capsule or a polytope. The prepared reader still depends on accuracy of the local line intersections.

Compare ordinary and affine preparations, their rejection order and the resulting surface points, including independent cold readers. The new affine admission path and downstream consumers have no current proof.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The public getter case requests one prepared surface and one separate cast per edit. It expects two hull reads across N probes versus at least N additional reads for N cold surfaces at 8 and 16 probes. An affine surface bypasses the hull getter altogether. A raw hull now feeds the captured point array to extraction. This reads one live points getter against two for separate capture and hull lookup. Only plane coefficients and local frame values survive for a polytope. The changed snapshots and edits require independent review and current results.

- satisfied: false

# src/physics/collision/AutoMovieGeometryPhysicalShapeRay.ts#AutoMovieGeometryPhysicalShapeRay.prepareCylinder

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`src/internal/physical-shape/ray/prepareCylinderCast.ts` binds two endpoints and a positive radius for a flat-ended cylinder. `spanEndpointCylinder` intersects the disk projection with the axial slab. `readRaySpan` handles an inside start. `src/physics/collision/AutoMovieGeometryPhysicalShapeRay.test.ts` covers barrel and cap hits across axes. Current verification is pending.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: One scaled norm supplies the cap normal. Opposite extremes use half the displacement if the full subtraction overflows. Slab clipping uses the original endpoints, including when their half length would underflow or overflow. The public reach case expects one radius read through 8 and 16 repeated casts versus one per cold preparation.
- Shape construction: Both cap planes and the radial quadratic use the original endpoints on one dyadic grid. Forming a rounded midpoint could shift the cap by more than a short ray travels.
- Spatial queries: The later entry and earlier exit give the intersection. An equal entry keeps the cap normal. A parallel ray still needs a radial test and a zero axial rate requires the origin to lie within the slab.
- Coupling: Axial and radial travel share the original ray parameter. Multiplication by the squared displacement removes the projection denominator even for subnormal transverse motion.
- Numerical decisions: Compare the two rational cap times, the two signed radical roots and reach before rounding. A vanishing quadratic coefficient leaves the radial constant to decide the axial case. The original endpoint grid costs integer arithmetic per ray and needs a cost comparison with separate cap and barrel casts.
- Approximation: Admission uses the supplied binary64 endpoints and direction. The barrel normal uses a square root truncated after 64 fractional grid bits. `rayCrossing` calculates coordinates from the signed crossing, independently of the reported travel. The speed used for the distance has at least 64 fractional grid bits. Compare the distance, cap and barrel normals and point residual with independent analytic controls.

Compare cap, rim, tangent and outside rays with exact disk and slab controls. The inside and slanted references in `src/internal/physical-shape/ray/prepareCylinderCast.test.ts` and the changed parallel decision await execution.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The returned cast captures copies of the endpoints, axis and radius. No caller endpoint is read on later rays. Editing the cylinder requires fresh preparation. Verify retained and restored casts against independent cylinders and count endpoint reads as well as radius reads. No current result covers the endpoint grid.

- satisfied: false

# src/physics/collision/AutoMovieGeometryPhysicalShapeRay.ts#AutoMovieGeometryPhysicalShapeRay.cast

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`src/internal/physical-shape/ray/castPhysicalShapeRay.ts` advances along a normalized ray by the caller's signed distance. It preserves the sample and metadata at the stopping point. An inside start hits immediately. The public analytic distance case in `src/physics/collision/AutoMovieGeometryPhysicalShapeRay.test.ts` covers scaled balls and misses. No current result is available.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: One field read is required per visited position. Only a hit requests six axis probes. The zero-tolerance public control expects eight reads for the crossing and one for the short miss per repetition at 8 and 16 repetitions.
- Shape construction: The caller supplies a signed distance field. The trace builds neither triangles nor mass properties.
- Spatial queries: A true distance bounds the empty segment ahead. For a plane at distance D along its normal the trace takes two position reads against more than two for uniform steps shorter than D / 2. A general callback without a distance bound cannot justify this skip.
- Coupling: Travel depends on each preceding distance. Normal probes are independent of further travel and preserve the original hit sample.
- Numerical decisions: At travel 1 a positive distance of 2⁻⁵⁴ cannot increase the parameter. Reporting a hit on stagnation violated a zero tolerance. The reader now accepts only a sample within tolerance. A positive miss at the reach ends the trace. Earlier stagnation throws `SolverRefusal("stalled")` before normal probes because a longer step could skip a surface.
- Approximation: The difference step is the largest of tolerance, the least positive binary64 value and the coordinate scale times the square root of machine epsilon. A zero difference returns a zero normal. General angular accuracy requires additional field regularity.

`src/internal/physical-shape/ray/castPhysicalShapeRay.test.ts` specifies seven reads and a zero normal at the ball centre, eight reads at an axial hit and a grazing path to a wall. Compare ordered reads and errors with independent analytic controls. Compare the stalled refusal with a positive miss exactly at reach. Neither the refusal nor the consumer paths have a current result.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Each invocation reads the supplied field afresh. The hit sample is returned directly after the six separate normal probes, without another centre read. No callback answers persist through edits. The public zero-tolerance case and the internal metadata controls still need a current run, including a changed and restored field.

- satisfied: false
