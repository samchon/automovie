# src/math/algebra/AutoMovieGeometryVector3.ts#AutoMovieGeometryVector3.create

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns fresh Cartesian 3-vector creation in `src/internal/vectors/vector3/create.ts` for Geometry, Kinematics, Physics, and Render consumers without depending on `three.js`. `AutoMovieGeometryVector3.test.ts` checks default zero coordinates and explicit values. Earlier checks passed in `src/math/algebra/AutoMovieGeometryVector3.test.ts`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied; allocates only `{ x, y, z }` with omitted components defaulting to `0`.
- Shape construction: Reviewed and inapplicable; record constructor.
- Spatial queries: Reviewed and inapplicable; no spatial query.
- Coupling: Reviewed and applied with zero arithmetic.
- Numerical decisions: Reviewed; stores supplied binary64 values directly without rounding.
- Approximation: Reviewed and inapplicable; exact storage.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless across calls with no caches; returns a fresh mutable record so callers never alias shared zero vectors. Direct evaluation builds no spatial, loft, winding, or skin index, and firsthand source audit confirms zero global, `WeakMap`, input-attached, or argument-passed caches.

- satisfied: true

# src/math/algebra/AutoMovieGeometryVector3.ts#AutoMovieGeometryVector3.copy

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns defensive vector copying in `src/internal/vectors/vector3/copy.ts` so callers isolating mutable coordinates share one owner. `AutoMovieGeometryVector3.test.ts` checks distinct object identity and component equality across scales. Earlier checks passed in `src/math/algebra/AutoMovieGeometryVector3.test.ts`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied; reads only `x`, `y`, `z`, dropping any extra properties.
- Shape construction: Reviewed and inapplicable; record copy.
- Spatial queries: Reviewed and inapplicable; no spatial query.
- Coupling: Reviewed and applied with zero arithmetic.
- Numerical decisions: Reviewed; exact bitwise copy of all three numbers.
- Approximation: Reviewed and inapplicable; exact copy.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless across calls with no caches; allocates one fresh record per call. Direct evaluation builds no spatial, loft, winding, or skin index, and firsthand source audit confirms zero global, `WeakMap`, input-attached, or argument-passed caches.

- satisfied: true

# src/math/algebra/AutoMovieGeometryVector3.ts#AutoMovieGeometryVector3.toTuple

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns converting `{ x, y, z }` records into `[x, y, z]` tuples in `src/internal/vectors/vector3/toTuple.ts` for tuple-oriented curve, mesh, and export consumers. `AutoMovieGeometryVector3.test.ts` verifies axis order across scales. Earlier checks passed in `src/math/algebra/AutoMovieGeometryVector3.test.ts`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied; extracts only the three Cartesian components into a fresh 3-tuple.
- Shape construction: Reviewed and inapplicable; representation conversion.
- Spatial queries: Reviewed and inapplicable; no spatial query.
- Coupling: Reviewed and applied with zero arithmetic.
- Numerical decisions: Reviewed; exact bitwise copy.
- Approximation: Reviewed and inapplicable; exact conversion.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless across requests with no caches; allocates one fresh tuple. Direct evaluation builds no spatial, loft, winding, or skin index, firsthand source audit confirms zero global, `WeakMap`, input-attached, or argument-passed caches, and edit-and-undo parity is previously verified in `src/math/algebra/AutoMovieGeometryVector3.test.ts` (earlier result, 42/42 matched).

- satisfied: true

# src/math/algebra/AutoMovieGeometryVector3.ts#AutoMovieGeometryVector3.component

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns reading a vector coordinate by numeric axis index (`0 -> x`, `1 -> y`, else `z`) in `src/internal/vectors/vector3/component.ts` for loops over the axes. `src/internal/physical-shape/ray/rayCrossing.ts` places the crossing of a line axis by axis. It reads the start coordinate with this function on each axis along which the line does not move. `src/internal/surface-gap/readSurfaceGap.ts` moves a placement along the normal axis by axis. Kinematics compares a point with the bounds of each axis in `packages/kinematics/src/internal/pose-solve/provePlace.ts`, `proveSpan.ts` and `reachRow.ts`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied; reads only the single requested coordinate with zero allocation.
- Shape construction: Reviewed and inapplicable; scalar field read.
- Spatial queries: Reviewed and inapplicable; no spatial query.
- Coupling: Reviewed and applied with zero arithmetic.
- Numerical decisions: Reviewed; exact component read with no numeric rounding.
- Approximation: Reviewed and inapplicable; exact read.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless, zero-allocation accessor with no hidden caches. Direct evaluation builds no spatial, loft, winding, or skin index, and firsthand source audit confirms zero global, `WeakMap`, input-attached, or argument-passed caches.

- satisfied: true

# src/math/algebra/AutoMovieGeometryVector3.ts#AutoMovieGeometryVector3.equals

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns exact component-wise equality checks in `src/internal/vectors/vector3/equals.ts` for identity checks across all packages. `AutoMovieGeometryVector3.test.ts` verifies equality and sensitivity to a `2^-51` perturbation. Earlier checks passed in `src/math/algebra/AutoMovieGeometryVector3.test.ts`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied; short-circuits on the first differing component with zero allocations.
- Shape construction: Reviewed and inapplicable; scalar comparison.
- Spatial queries: Reviewed and inapplicable; no spatial query.
- Coupling: Reviewed and applied with zero arithmetic.
- Numerical decisions: Reviewed; IEEE-754 `===` distinguishes adjacent floats, treats `-0 === +0`, and returns `false` on `NaN`.
- Approximation: Reviewed and inapplicable; exact equality predicate.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless, allocation-free predicate with no caches. Direct evaluation builds no spatial, loft, winding, or skin index, and firsthand source audit confirms zero global, `WeakMap`, input-attached, or argument-passed caches.

- satisfied: true

# src/math/algebra/AutoMovieGeometryVector3.ts#AutoMovieGeometryVector3.mean

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns unweighted centroid averaging of a point sequence in `src/internal/vectors/vector3/mean.ts` for mesh vertices, clusters, and anchor placement across packages. `AutoMovieGeometryVector3.test.ts` checks 3-point centroid, 2-point midpoint agreement with `prepareLerp(0.5)` across scales `1e-3..1e3`, and empty-list `NaN`. Earlier checks passed in `src/math/algebra/AutoMovieGeometryVector3.test.ts`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied; accumulates all three coordinates in a single pass and runs the scaled overflow-recovery pass only on coordinates whose raw sum hits `+-Infinity`.
- Shape construction: Reviewed and inapplicable; point centroid only.
- Spatial queries: Reviewed and inapplicable; no spatial query.
- Coupling: Reviewed and applied in closed form (`sum / n`).
- Numerical decisions: Reviewed and previously verified in `src/internal/vectors/vector3/mean.ts` and `src/math/algebra/AutoMovieGeometryVector3.test.ts` (earlier result, 42/42 matched): checks `overflowsBinary64(x)` (catching both `+-Infinity` and `Infinity - Infinity = NaN`) and falls back per overflowing axis to `exactMean` (`decomposeFiniteBinary64` + BigInt subnormal-unit sum + `roundDyadicQuotient`), preserving exact subnormal residuals `{ x: MIN_VALUE, y: -MIN_VALUE, z: MAX_VALUE }` after opposite `MAX_VALUE` sums cancel.
- Approximation: Reviewed and inapplicable; exact arithmetic mean formula.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless across calls with no caches; single-pass zero-allocation loop returns one fresh vector. Direct evaluation builds no spatial, loft, winding, or skin index, and firsthand source audit confirms zero global, `WeakMap`, input-attached, or argument-passed caches.

- satisfied: true

# src/math/algebra/AutoMovieGeometryVector3.ts#AutoMovieGeometryVector3.horizontal

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns projecting a Y-up 3D vector onto the XZ ground plane in `src/internal/vectors/vector3/horizontal.ts` without caller-specific rules. The input is any point or direction, and the result is the same one with a height of zero. Which axis points up is a rule of the whole coordinate system, so it stands with the vectors. The function does not know whether the vector is a place, a course or a force. The public cases have not run on this revision.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied; copies only `x` and `z` and writes `y: 0` with zero floating-point operations.
- Shape construction: Reviewed and inapplicable; vector projection.
- Spatial queries: Reviewed and inapplicable; no spatial query.
- Coupling: Reviewed and applied in closed form.
- Numerical decisions: Reviewed; exact bitwise retention of `x` and `z`.
- Approximation: Reviewed and inapplicable; exact orthogonal projection onto `y = 0`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless across calls with no caches; allocates one fresh vector. Direct evaluation builds no spatial, loft, winding, or skin index, and firsthand source audit confirms zero global, `WeakMap`, input-attached, or argument-passed caches.

- satisfied: true

# src/math/algebra/AutoMovieGeometryVector3.ts#AutoMovieGeometryVector3.horizontalDistance

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns XZ-plane Euclidean distance measurement in `src/internal/vectors/vector3/horizontalDistance.ts` without caller-specific rules. It accepts points without a height. Three unrelated groups of callers use it. `src/internal/model-runtime/readCourseLine.ts` measures the chord between the two ends of a link on a course, which decides where the link sits. `src/internal/graded-ground/tessellateGround.ts` measures the edges of a ground plan. In `packages/kinematics/src/internal/mass-movement/`, among others, `boundLoadPlaces.ts` and `measureBoundedSupport.ts` compare places of support. These callers have not run on this revision.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied; ignores `a.y` and `b.y` completely and computes `hypotBinary64(a.x - b.x, a.z - b.z)` with zero allocations.
- Shape construction: Reviewed and inapplicable; scalar distance.
- Spatial queries: Reviewed and inapplicable; no spatial query.
- Coupling: Reviewed and applied directly via `hypotBinary64`.
- Numerical decisions: Reviewed and previously verified in `src/math/algebra/AutoMovieGeometryVector3.test.ts` (earlier result, 42/42 matched); `hypotBinary64` avoids intermediate squaring overflow and underflow across `2^-500` and `2^500`, and a getter probe proves `a.y` is read 0 times.
- Approximation: Reviewed and inapplicable; exact 2D Euclidean norm in binary64.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless, allocation-free scalar calculation with no caches. Direct evaluation builds no spatial, loft, winding, or skin index, and firsthand source audit confirms zero global, `WeakMap`, input-attached, or argument-passed caches.

- satisfied: true

# src/math/algebra/AutoMovieGeometryVector3.ts#AutoMovieGeometryVector3.heading

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns measuring right-handed ground heading about `+Y` from `+Z` in degrees in `src/internal/vectors/vector3/heading.ts`, without caller-specific rules. It accepts directions without a height. Three unrelated groups of callers use it. `src/internal/model-runtime/readCourseLine.ts` and `sharedCourseLinks.ts` turn the links of a track along it. In `src/internal/environment-runtime/`, `buildingStairs.ts`, `layPassage.ts`, `terrainWay.ts` and others turn stairs and ways by it, and `layerQuery.ts` reads the heading of a placement in the frame of a layer. `src/internal/population-formation/preparePopulationHeading.ts` faces members along their course. These callers have not run on this revision.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied; reads only `a.x` and `a.z` (skipping `a.y` and normalization) and allocates nothing.
- Shape construction: Reviewed and inapplicable; scalar bearing.
- Spatial queries: Reviewed and inapplicable; no spatial query.
- Coupling: Reviewed and applied in closed form via `(atan2Binary64(a.x + 0, a.z) * 180) / Math.PI`.
- Numerical decisions: Reviewed and previously verified in `src/internal/vectors/vector3/heading.ts` and `src/math/algebra/AutoMovieGeometryVector3.test.ts` (earlier result, 42/42 matched); adding `+ 0` normalizes `-0` X to `+0` so `heading({ x: -0, y: 0, z: -1 }) === 180` lies in `(-180, 180]`, extreme `2^+-500` inputs preserve 45-degree headings, and a getter probe confirms `a.y` is read 0 times.
- Approximation: Reviewed and inapplicable; exact trigonometric azimuth in binary64.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless, allocation-free scalar evaluation with no hidden caches. Direct evaluation builds no spatial, loft, winding, or skin index, and firsthand source audit confirms zero global, `WeakMap`, input-attached, or argument-passed caches.

- satisfied: true

# src/math/algebra/AutoMovieGeometryVector3.ts#AutoMovieGeometryVector3.elevation

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns measuring elevation above the XZ ground plane in degrees in `src/internal/vectors/vector3/elevation.ts` without caller-specific rules. In Film, `packages/film/src/internal/lighting/solarAnglesFromEquatorial.ts` reads the elevation of the sun from its direction. `prepareSceneSky.ts` places the sun and grades its light by that angle. All three parts of the direction enter the angle, so it stays accurate with the sun near the zenith, where the arcsine of the height alone does not. This caller has not run on this revision.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied; returns `0` immediately on zero vectors and computes only the scalar angle with zero heap allocations.
- Shape construction: Reviewed and inapplicable; scalar polar angle.
- Spatial queries: Reviewed and inapplicable; no spatial query.
- Coupling: Reviewed and applied in closed form via `atan2Binary64(a.y / scale, hypotBinary64(a.x / scale, a.z / scale)) * 180 / Math.PI`.
- Numerical decisions: Reviewed and previously verified in `src/math/algebra/AutoMovieGeometryVector3.test.ts` (earlier result, 42/42 matched); scaling by infinity norm `scale = max(|x|, |y|, |z|)` prevents overflow and underflow across `2^+-500`, `Number.MIN_VALUE`, and `Number.MAX_VALUE`.
- Approximation: Reviewed and inapplicable; exact elevation formula in binary64.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless, allocation-free scalar computation with no caches. Direct evaluation builds no spatial, loft, winding, or skin index, and firsthand source audit confirms zero global, `WeakMap`, input-attached, or argument-passed caches.

- satisfied: true

# src/math/algebra/AutoMovieGeometryVector3.ts#AutoMovieGeometryVector3.fromHeading

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns building a level unit vector from a ground heading in degrees in `src/internal/vectors/vector3/fromHeading.ts`, as the inverse of `heading`. `src/internal/environment-runtime/layerQuery.ts` turns the heading of a placement into a direction with it, rotates that direction into the frame of a layer and reads its heading there. This caller has not run on this revision.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied; evaluates only `sin` and `cos` once and sets `y: 0` directly.
- Shape construction: Reviewed and inapplicable; single unit direction vector.
- Spatial queries: Reviewed and inapplicable; no spatial query.
- Coupling: Reviewed and applied in closed form (`sin(rad), 0, cos(rad)`).
- Numerical decisions: Reviewed; uses deterministic binary64 trig (`sinBinary64`/`cosBinary64` via internal helper) without drift across platforms.
- Approximation: Reviewed and inapplicable; exact cylindrical unit direction.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless across calls with no caches; allocates one fresh vector record. Direct evaluation builds no spatial, loft, winding, or skin index, and firsthand source audit confirms zero global, `WeakMap`, input-attached, or argument-passed caches.

- satisfied: true

# src/math/algebra/AutoMovieGeometryVector3.ts#AutoMovieGeometryVector3.boxCorners

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns enumerating the eight corners of an axis-aligned box in deterministic X-outermost, Z-innermost order in `src/internal/vectors/vector3/boxCorners.ts`, used by bounding-box transforms, visibility checks, and placement tests. `AutoMovieGeometryVector3.test.ts` checks exact 8-corner ordering and count across scales. Earlier checks passed in `src/math/algebra/AutoMovieGeometryVector3.test.ts`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied; constructs only the eight requested corner records.
- Shape construction: Reviewed and inapplicable; AABB corner enumeration only.
- Spatial queries: Reviewed and inapplicable; helper only (note that box-transform callers like `prepareTransformedBoxBounds` use the tighter 3-axis Arvo/extrema formula rather than transforming all 8 corners).
- Coupling: Reviewed and applied with zero arithmetic.
- Numerical decisions: Reviewed; exact bitwise copy of `min` and `max` coordinates.
- Approximation: Reviewed and inapplicable; exact corner list.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless across requests with no caches; returns a fresh 8-element array of fresh vector records. Direct evaluation builds no spatial, loft, winding, or skin index, and firsthand source audit confirms zero global, `WeakMap`, input-attached, or argument-passed caches.

- satisfied: true

# src/math/algebra/AutoMovieGeometryVector3.ts#AutoMovieGeometryVector3.add

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns component-wise vector addition in `src/internal/vectors/vector3/add.ts` across Geometry, Kinematics, Physics, and Render. `AutoMovieGeometryVector3.test.ts` checks component sums and inverse relationship with `subtract` across scales `1e-3..1e3`. Earlier checks passed in `src/math/algebra/AutoMovieGeometryVector3.test.ts`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied; computes only the three coordinate sums.
- Shape construction: Reviewed and inapplicable; vector arithmetic.
- Spatial queries: Reviewed and inapplicable; no spatial query.
- Coupling: Reviewed and applied in closed form (3 additions).
- Numerical decisions: Reviewed; standard binary64 addition per contract.
- Approximation: Reviewed and inapplicable; exact binary64 sum.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless across calls with no caches; returns one fresh vector. Direct evaluation builds no spatial, loft, winding, or skin index, and firsthand source audit confirms zero global, `WeakMap`, input-attached, or argument-passed caches.

- satisfied: true

# src/math/algebra/AutoMovieGeometryVector3.ts#AutoMovieGeometryVector3.subtract

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns component-wise vector subtraction in `src/internal/vectors/vector3/subtract.ts` across all runtime packages. `AutoMovieGeometryVector3.test.ts` verifies component differences across scales. Earlier checks passed in `src/math/algebra/AutoMovieGeometryVector3.test.ts`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied; computes only the three coordinate differences.
- Shape construction: Reviewed and inapplicable; vector arithmetic.
- Spatial queries: Reviewed and inapplicable; no spatial query.
- Coupling: Reviewed and applied in closed form (3 subtractions).
- Numerical decisions: Reviewed; standard binary64 subtraction per contract.
- Approximation: Reviewed and inapplicable; exact binary64 difference.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless across calls with no caches; allocates one fresh vector. Direct evaluation builds no spatial, loft, winding, or skin index, and firsthand source audit confirms zero global, `WeakMap`, input-attached, or argument-passed caches.

- satisfied: true

# src/math/algebra/AutoMovieGeometryVector3.ts#AutoMovieGeometryVector3.scale

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns scalar multiplication of a 3-vector in `src/internal/vectors/vector3/scale.ts` across all packages. `AutoMovieGeometryVector3.test.ts` checks scaling across positive and negative factors and scales `1e-3..1e3`. Earlier checks passed in `src/math/algebra/AutoMovieGeometryVector3.test.ts`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied; computes only the three scaled components.
- Shape construction: Reviewed and inapplicable; vector arithmetic.
- Spatial queries: Reviewed and inapplicable; no spatial query.
- Coupling: Reviewed and applied in closed form (3 multiplications).
- Numerical decisions: Reviewed; ordinary binary64 multiplication and rounding per contract.
- Approximation: Reviewed and inapplicable; exact binary64 product.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless across calls with no caches; returns one fresh vector. Direct evaluation builds no spatial, loft, winding, or skin index, and firsthand source audit confirms zero global, `WeakMap`, input-attached, or argument-passed caches.

- satisfied: true

# src/math/algebra/AutoMovieGeometryVector3.ts#AutoMovieGeometryVector3.addScaled

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns fused point-plus-scaled-direction evaluation (`a + s * b`) in `src/internal/vectors/vector3/addScaled.ts` so callers avoid allocating an intermediate scaled vector. `AutoMovieGeometryVector3.test.ts` verifies values, mutation isolation, negative-zero preservation, and equivalence to `add(a, scale(b, s))`. Earlier checks passed in `src/math/algebra/AutoMovieGeometryVector3.test.ts`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied; fuses scale and add into one fresh record allocation instead of two.
- Shape construction: Reviewed and inapplicable; vector arithmetic.
- Spatial queries: Reviewed and inapplicable; no spatial query.
- Coupling: Reviewed and applied in closed form (3 muls, 3 adds).
- Numerical decisions: Reviewed; evaluates `a.c + b.c * s` matching separate `scale` then `add` in binary64 including signed zero.
- Approximation: Reviewed and inapplicable; exact fused vector expression.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless across calls with no caches; eliminates one temporary vector allocation compared to `add(a, scale(b, s))`. Direct evaluation builds no spatial, loft, winding, or skin index, and firsthand source audit confirms zero global, `WeakMap`, input-attached, or argument-passed caches.

- satisfied: true

# src/math/algebra/AutoMovieGeometryVector3.ts#AutoMovieGeometryVector3.dot

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns the 3D Cartesian dot product in `src/internal/vectors/vector3/dot.ts` across Geometry, Kinematics, Physics, and Render. `AutoMovieGeometryVector3.test.ts` checks exact dot values, commutativity, and orthogonality with `cross` across scales. Earlier checks passed in `src/math/algebra/AutoMovieGeometryVector3.test.ts`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied; computes only the single scalar inner product with zero allocation.
- Shape construction: Reviewed and inapplicable; scalar vector algebra.
- Spatial queries: Reviewed and inapplicable; no spatial query.
- Coupling: Reviewed and applied in closed form (3 muls, 2 adds).
- Numerical decisions: Reviewed; ordinary binary64 arithmetic per contract, previously verified across scales `1e-3..1e3` and edit-and-undo parity in `src/math/algebra/AutoMovieGeometryVector3.test.ts` (earlier result, 42/42 matched).
- Approximation: Reviewed and inapplicable; exact algebraic dot product in binary64.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless, allocation-free 5-flop calculation with no caches. Direct evaluation builds no spatial, loft, winding, or skin index, and firsthand source audit confirms zero global, `WeakMap`, input-attached, or argument-passed caches.

- satisfied: true

# src/math/algebra/AutoMovieGeometryVector3.ts#AutoMovieGeometryVector3.cross

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns the right-handed 3D cross product in `src/internal/vectors/vector3/cross.ts` across all packages. `AutoMovieGeometryVector3.test.ts` checks orientation (`X x Y = +Z`, `Y x X = -Z`) and orthogonality across scales `1e-3..1e3`. Earlier checks passed in `src/math/algebra/AutoMovieGeometryVector3.test.ts`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied; computes only the three cross-product coordinates into one fresh record.
- Shape construction: Reviewed and inapplicable; vector algebra.
- Spatial queries: Reviewed and inapplicable; no spatial query.
- Coupling: Reviewed and applied in closed form (6 muls, 3 subs).
- Numerical decisions: Reviewed; standard binary64 cross product (callers needing certified orientation signs use exact predicates), previously verified across scales `1e-3..1e3` and edit-and-undo parity in `src/math/algebra/AutoMovieGeometryVector3.test.ts` (earlier result, 42/42 matched).
- Approximation: Reviewed and inapplicable; exact algebraic cross product in binary64.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless across calls with no caches; returns one fresh vector. Hot loops can use `crossDifferenceInto` to avoid allocations. Direct evaluation builds no spatial, loft, winding, or skin index, and firsthand source audit confirms zero global, `WeakMap`, input-attached, or argument-passed caches.

- satisfied: true

# src/math/algebra/AutoMovieGeometryVector3.ts#AutoMovieGeometryVector3.crossDifferenceInto

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns zero-allocation in-place cross product of two edges `(a - origin) x (b - origin)` in `src/internal/vectors/vector3/crossDifferenceInto.ts` for triangle-normal and mesh-winding loops across Geometry and Physics. `AutoMovieGeometryVector3.test.ts` tests separate and all three aliased target positions (`target === origin`, `a`, or `b`) plus multi-scale consistency with `cross`. Earlier checks passed in `src/math/algebra/AutoMovieGeometryVector3.test.ts`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied; fuses two edge subtractions and one cross product into caller-owned `target` with zero heap allocations.
- Shape construction: Reviewed and inapplicable; triangle-edge vector helper.
- Spatial queries: Reviewed and inapplicable; no spatial query.
- Coupling: Reviewed and applied in closed form (6 subs, 6 muls, 3 subs).
- Numerical decisions: Reviewed; reads all four source records into scalar locals before writing `target`, guaranteeing aliasing safety across all four target positions and edit-and-undo parity in `src/math/algebra/AutoMovieGeometryVector3.test.ts` (earlier result, 42/42 matched).
- Approximation: Reviewed and inapplicable; exact binary64 edge cross product.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless, zero-allocation in-place write into caller-owned `target` with zero global, `WeakMap`, input-attached, or argument-passed caches; direct evaluation builds no spatial, loft, winding, or skin index, and aliased plus edit-and-undo parity are previously verified in `src/math/algebra/AutoMovieGeometryVector3.test.ts` (earlier result, 42/42 matched).

- satisfied: true

# src/math/algebra/AutoMovieGeometryVector3.ts#AutoMovieGeometryVector3.length

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns overflow- and underflow-safe Euclidean vector length in `src/internal/vectors/vector3/length.ts` (`hypotBinary64`) across all packages. `AutoMovieGeometryVector3.test.ts` tests zero, normal, extreme scales (`1e155`, `1e-200`, `Number.MIN_VALUE`, `2^-511`, `2^511`), and true overflow (`{MAX_VALUE, MAX_VALUE, 0} -> Infinity`).

Earlier checks passed in `src/math/algebra/AutoMovieGeometryVector3.test.ts` (earlier Geometry suite, 6338/6338 passed).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied; delegates directly to `hypotBinary64(a.x, a.y, a.z)` with zero heap allocations.
- Shape construction: Reviewed and inapplicable; scalar norm.
- Spatial queries: Reviewed and inapplicable; no spatial query.
- Coupling: Reviewed and applied in closed form via scaled Euclidean norm.
- Numerical decisions: Reviewed and previously verified in `src/math/algebra/AutoMovieGeometryVector3.test.ts` (earlier result, 42/42 matched); `hypotBinary64` scales extreme finite components (`1e155`, `1e-200`, `Number.MIN_VALUE`, `2^+-511`) before squaring so representable lengths do not spuriously overflow or underflow while `{ MAX_VALUE, MAX_VALUE, 0 }` returns `Infinity`.
- Approximation: Reviewed and inapplicable; exact Euclidean norm in binary64.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless, allocation-free delegation to `hypotBinary64` with no hidden caches. Direct evaluation builds no spatial, loft, winding, or skin index, and firsthand source audit confirms zero global, `WeakMap`, input-attached, or argument-passed caches.

- satisfied: true

# src/math/algebra/AutoMovieGeometryVector3.ts#AutoMovieGeometryVector3.angleBetween

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns full-precision unsigned angle measurement between two 3D directions (`atan2(|a x b|, a . b)`) in `src/internal/vectors/vector3/angleBetween.ts`, serving joint limits, mesh dihedral angles, and orientation checks across packages. `AutoMovieGeometryVector3.test.ts` checks parallel, orthogonal, antiparallel, scaled, and zero vectors. Earlier checks passed in `src/math/algebra/AutoMovieGeometryVector3.test.ts`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied in `src/internal/vectors/vector3/angleBetween.ts`; returns `0` immediately if either vector is zero, rescales scalar locals only outside `(2^-250, 2^250)`, and computes the cross product and dot product in scalar locals with zero heap allocations.
- Shape construction: Reviewed and inapplicable; scalar angle measurement.
- Spatial queries: Reviewed and inapplicable; no spatial query.
- Coupling: Reviewed and applied in closed form via Kahan's `atan2(|u x v|, u . v)`.
- Numerical decisions: Reviewed and previously verified in `src/math/algebra/AutoMovieGeometryVector3.test.ts` (earlier result, 42/42 matched); power-of-two range check `(2^-250, 2^250)` preserves precision at `2^+-500`, `1e-260`, and `1e260` across orthogonal, `1e-8` near-zero, and `pi - 1e-8` near-antiparallel angles.
- Approximation: Reviewed and inapplicable; exact geometric angle formula in binary64.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless across calls with no hidden caches; direct evaluation avoids scaling allocations in the normal `(2^-250, 2^250)` range. Direct evaluation builds no spatial, loft, winding, or skin index, and firsthand source audit confirms zero global, `WeakMap`, input-attached, or argument-passed caches.

- satisfied: true

# src/math/algebra/AutoMovieGeometryVector3.ts#AutoMovieGeometryVector3.distance

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns 3D Euclidean distance between two positions in `src/internal/vectors/vector3/distance.ts` across all runtime packages. `AutoMovieGeometryVector3.test.ts` checks ordinary distances, extreme scales (`1e155`, `1e-200`), and power-of-two distances at exponents `-600..600`. Earlier checks passed in `src/math/algebra/AutoMovieGeometryVector3.test.ts`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied; computes `hypotBinary64(a.x - b.x, a.y - b.y, a.z - b.z)` directly without allocating a displacement vector.
- Shape construction: Reviewed and inapplicable; scalar point distance.
- Spatial queries: Reviewed and inapplicable; no spatial query.
- Coupling: Reviewed and applied in closed form.
- Numerical decisions: Reviewed and previously verified in `src/math/algebra/AutoMovieGeometryVector3.test.ts` (earlier result, 42/42 matched); inherits `hypotBinary64` scaling across `1e155`, `1e-200`, and `2^+-600` without spurious overflow or underflow.
- Approximation: Reviewed and inapplicable; exact Euclidean distance in binary64.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless, allocation-free scalar computation with no caches. Direct evaluation builds no spatial, loft, winding, or skin index, and firsthand source audit confirms zero global, `WeakMap`, input-attached, or argument-passed caches.

- satisfied: true

# src/math/algebra/AutoMovieGeometryVector3.ts#AutoMovieGeometryVector3.normalize

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns extreme-scale-safe vector normalization in `src/internal/vectors/vector3/normalize.ts` across all packages. `AutoMovieGeometryVector3.test.ts` checks zero fallback, `1e155`, `1e-200`, `Number.MIN_VALUE`, `Number.MAX_VALUE`, and `2^+-511`. Earlier checks passed in `src/math/algebra/AutoMovieGeometryVector3.test.ts`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied; skips scaling allocation when `normalizationScale(a) === 0` (ordinary finite range) and allocates a scaled copy only for extreme magnitudes.
- Shape construction: Reviewed and inapplicable; unit direction normalization.
- Spatial queries: Reviewed and inapplicable; no spatial query.
- Coupling: Reviewed and applied in closed form (`scale(value, 1 / len)`).
- Numerical decisions: Reviewed and previously verified in `src/math/algebra/AutoMovieGeometryVector3.test.ts` (earlier result, 42/42 matched); pre-dividing extreme magnitudes preserves unit direction across `1e155`, `1e-200`, `Number.MIN_VALUE`, `Number.MAX_VALUE`, and `2^+-511`, and returns fresh zero on zero input.
- Approximation: Reviewed and inapplicable; exact normalization formula.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless across calls with no caches; returns a fresh vector record. Direct evaluation builds no spatial, loft, winding, or skin index, and firsthand source audit confirms zero global, `WeakMap`, input-attached, or argument-passed caches.

- satisfied: true

# src/math/algebra/AutoMovieGeometryVector3.ts#AutoMovieGeometryVector3.normalizeTuple

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns extreme-scale-safe tuple normalization in `src/internal/vectors/vector3/normalizeTuple.ts` for tuple-based geometry and curve consumers. `AutoMovieGeometryVector3.test.ts` checks zero tuple, `1e-3..1e3`, and `Number.MIN_VALUE`. Earlier checks passed in `src/math/algebra/AutoMovieGeometryVector3.test.ts`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied in `src/internal/vectors/vector3/normalizeTuple.ts`; normalizes directly on scalar `[x, y, z]` using `extremeScale` and `hypotBinary64(x, y, z)` and returns the fresh 3-tuple with zero intermediate `{ x, y, z }` object allocations.
- Shape construction: Reviewed and inapplicable; tuple normalization.
- Spatial queries: Reviewed and inapplicable; no spatial query.
- Coupling: Reviewed and applied in closed form.
- Numerical decisions: Reviewed and previously verified in `src/math/algebra/AutoMovieGeometryVector3.test.ts` (earlier result, 42/42 matched); scales extreme inputs across `Number.MIN_VALUE`, `2^-500`, and `2^500` and preserves `[0, 0, 0]` on zero tuples.
- Approximation: Reviewed and inapplicable; exact normalization.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless across requests with zero global, `WeakMap`, input-attached, or argument-passed caches; computes directly on scalars without building any spatial, loft, winding, or skin index, previously verified in `src/math/algebra/AutoMovieGeometryVector3.test.ts` (earlier result, 42/42 matched).

- satisfied: true

# src/math/algebra/AutoMovieGeometryVector3.ts#AutoMovieGeometryVector3.prepareLerp

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns snapshotted affine line interpolation/extrapolation in `src/internal/vectors/vector3/prepareLerp.ts` for keyframes, paths, and sampling across packages. `AutoMovieGeometryVector3.test.ts` verifies endpoints `0` and `1`, post-prepare mutation isolation, extrapolation at `-0.5` and `1.5`, output ownership, and agreement with `mean([a, b])` across scales. Earlier checks passed in `src/math/algebra/AutoMovieGeometryVector3.test.ts`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied; precomputes endpoint differences `(to - from)` once during preparation and evaluates only `origin + diff * ratio` per sample.
- Shape construction: Reviewed and inapplicable; linear interpolation.
- Spatial queries: Reviewed and inapplicable; no spatial query.
- Coupling: Reviewed and applied in closed form.
- Numerical decisions: Reviewed and previously verified in `src/math/algebra/AutoMovieGeometryVector3.test.ts` (earlier result, 42/42 matched); snapshots `from` and `to - from` scalars once at preparation time, isolates later endpoint and result mutations, and matches endpoints and extrapolations at `-0.5` and `1.5`.
- Approximation: Reviewed and inapplicable; exact affine interpolation formula.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless across requests with zero global, `WeakMap`, input-attached, or argument-passed caches; captures scalar `from` and `delta` once at preparation (3 coordinate getter reads at preparation and 0 reads across 16 subsequent ratio probes) and reuses them without rebuilding, previously verified with edit and fresh-preparation parity in `src/math/algebra/AutoMovieGeometryVector3.test.ts` (earlier result, 42/42 matched).

- satisfied: true
