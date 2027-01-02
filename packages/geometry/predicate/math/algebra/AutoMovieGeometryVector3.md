# src/math/algebra/AutoMovieGeometryVector3.ts#AutoMovieGeometryVector3.create

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`create` forwards components to `src/internal/vectors/vector3/create.ts#create`, returning a fresh vector with omitted components defaulting to zero. It owns vector record creation in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: One fresh vector is requested; constant field assignment.
- Shape construction: Inapplicable; no shape is constructed.
- Spatial queries: Inapplicable; no spatial search is used.
- Coupling: Omitted components couple to zero defaults; supplied numbers are stored directly.
- Numerical decisions: Exact binary64 field values.
- Approximation: No approximation.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless; fresh record per call, no cache.
- satisfied: true

# src/math/algebra/AutoMovieGeometryVector3.ts#AutoMovieGeometryVector3.copy

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`copy` forwards a vector to `src/internal/vectors/vector3/copy.ts#copy`, returning a fresh record. It owns vector copying in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: One fresh copy is requested; three field reads/writes.
- Shape construction: Inapplicable; no shape is constructed.
- Spatial queries: Inapplicable; no spatial search is used.
- Coupling: Components are copied independently of extra source members.
- Numerical decisions: Exact binary64 copies.
- Approximation: No approximation.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless; fresh record per call, no cache.
- satisfied: true

# src/math/algebra/AutoMovieGeometryVector3.ts#AutoMovieGeometryVector3.toTuple

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`toTuple` forwards a vector to `src/internal/vectors/vector3/toTuple.ts#toTuple`, returning a fresh XYZ tuple. It owns vector tuple conversion in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: One fresh tuple is requested; three field writes.
- Shape construction: Inapplicable; no shape is constructed.
- Spatial queries: Inapplicable; no spatial search is used.
- Coupling: Component order couples to the XYZ tuple layout.
- Numerical decisions: Exact binary64 copies.
- Approximation: No approximation.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless; fresh tuple per call, no cache.
- satisfied: true

# src/math/algebra/AutoMovieGeometryVector3.ts#AutoMovieGeometryVector3.component

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`component` forwards a vector and axis index to `src/internal/vectors/vector3/component.ts#component`, returning the selected component (0=X, 1=Y, else Z). It owns indexed component access in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: One scalar is requested; constant selection.
- Shape construction: Inapplicable; no shape is constructed.
- Spatial queries: Inapplicable; no spatial search is used.
- Coupling: Axis index maps to X/Y/Z with any other index reading Z as documented.
- Numerical decisions: Exact binary64 read.
- Approximation: No approximation.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless; no cache.
- satisfied: true

# src/math/algebra/AutoMovieGeometryVector3.ts#AutoMovieGeometryVector3.equals

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`equals` forwards two vectors to `src/internal/vectors/vector3/equals.ts#equals`, comparing x, y and z exactly. It owns exact vector equality in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: One Boolean equality is requested; three exact comparisons.
- Shape construction: Inapplicable; no shape is constructed.
- Spatial queries: Inapplicable; no spatial search is used.
- Coupling: Corresponding components are paired; no tolerance is coupled.
- Numerical decisions: Exact binary64 equality in `equals.ts`.
- Approximation: No approximation; callers needing tolerance use `distance`.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless; no cache.
- satisfied: true

# src/math/algebra/AutoMovieGeometryVector3.ts#AutoMovieGeometryVector3.mean

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`mean` forwards points to `src/internal/vectors/vector3/mean.ts#mean`, returning their equal-weight centroid. It owns point averaging in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: One centroid is requested; linear pass over points summing each coordinate.
- Shape construction: Inapplicable; no shape is constructed.
- Spatial queries: Inapplicable; no spatial search is used.
- Coupling: Coordinate sums and point count couple to the arithmetic mean.
- Numerical decisions: Binary64 accumulation/division in `mean.ts`.
- Approximation: No approximation beyond binary64 accumulation rounding.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless; fresh vector per call, no cache.
- satisfied: true

# src/math/algebra/AutoMovieGeometryVector3.ts#AutoMovieGeometryVector3.horizontal

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`horizontal` forwards a vector to `src/internal/vectors/vector3/horizontal.ts#horizontal`, returning a fresh copy with zero Y. It owns ground-plane projection in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: One projected vector is requested; X/Z copy and Y zero.
- Shape construction: Inapplicable; no shape is constructed.
- Spatial queries: Inapplicable; no spatial search is used.
- Coupling: Y is set to zero while X/Z stay unchanged.
- Numerical decisions: Exact binary64 copies.
- Approximation: No approximation.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless; fresh vector per call, no cache.
- satisfied: true

# src/math/algebra/AutoMovieGeometryVector3.ts#AutoMovieGeometryVector3.horizontalDistance

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`horizontalDistance` forwards two XZ records to `src/internal/vectors/vector3/horizontalDistance.ts#horizontalDistance`, returning plan distance in the XZ plane. It owns plan-distance measurement in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: Only XZ distance is requested; two differences and one norm.
- Shape construction: Inapplicable; no shape is constructed.
- Spatial queries: Inapplicable; no spatial search is used.
- Coupling: X and Z differences combine through the planar norm ignoring heights.
- Numerical decisions: Binary64 distance computation in `horizontalDistance.ts`.
- Approximation: No approximation beyond binary64 rounding.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless; no cache.
- satisfied: true

# src/math/algebra/AutoMovieGeometryVector3.ts#AutoMovieGeometryVector3.heading

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`heading` forwards an XZ record to `src/internal/vectors/vector3/heading.ts#heading`, returning the turn about +Y from +Z in degrees in `(-180,180]`. It owns planar heading measurement in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: One heading angle is requested; atan2 of X/Z converted to degrees.
- Shape construction: Inapplicable; no shape is constructed.
- Spatial queries: Inapplicable; no spatial search is used.
- Coupling: X and Z couple through atan2 and angle wrapping; height and length do not affect it; a vertical direction yields 0 as documented.
- Numerical decisions: Binary64 atan2 and degree conversion in `heading.ts`.
- Approximation: No approximation beyond binary64 trig rounding.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless; no cache.
- satisfied: true

# src/math/algebra/AutoMovieGeometryVector3.ts#AutoMovieGeometryVector3.elevation

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`elevation` forwards a vector to `src/internal/vectors/vector3/elevation.ts#elevation`, returning elevation degrees in `[-90,90]`. It owns elevation measurement in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: One elevation angle is requested; height/length ratio and degree conversion.
- Shape construction: Inapplicable; no shape is constructed.
- Spatial queries: Inapplicable; no spatial search is used.
- Coupling: Height relative to total length is coupled; length scaling cancels and the zero vector yields 0.
- Numerical decisions: Binary64 trig/degree arithmetic in `elevation.ts`.
- Approximation: No approximation beyond binary64 rounding.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless; no cache.
- satisfied: true

# src/math/algebra/AutoMovieGeometryVector3.ts#AutoMovieGeometryVector3.fromHeading

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`fromHeading` forwards heading degrees to `src/internal/vectors/vector3/fromHeading.ts#fromHeading`, returning `(sin heading, 0, cos heading)`. It owns heading-to-direction construction in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: One level unit vector is requested; two trig evaluations.
- Shape construction: Inapplicable; no shape is constructed.
- Spatial queries: Inapplicable; no spatial search is used.
- Coupling: Heading degrees couple to the sine/cosine components; Y is zero.
- Numerical decisions: Binary64 sine/cosine in `fromHeading.ts`.
- Approximation: No approximation beyond binary64 trig rounding.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless; fresh vector per call, no cache.
- satisfied: true

# src/math/algebra/AutoMovieGeometryVector3.ts#AutoMovieGeometryVector3.boxCorners

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`boxCorners` forwards min/max vectors to `src/internal/vectors/vector3/boxCorners.ts#boxCorners`, returning eight corners in X-outermost, Z-innermost order. It owns box-corner listing in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: Eight corner vectors are requested; constant nested combinations of min/max coordinates.
- Shape construction: A box-corner list is derived from existing min/max coordinates; no faces or volume are built.
- Spatial queries: Inapplicable; no spatial search is used.
- Coupling: Min and max coordinate choices couple to the documented corner order.
- Numerical decisions: Exact binary64 field selection.
- Approximation: No approximation.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless; fresh vector array per call, no cache.
- satisfied: true

# src/math/algebra/AutoMovieGeometryVector3.ts#AutoMovieGeometryVector3.add

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`add` forwards two vectors to `src/internal/vectors/vector3/add.ts#add`, returning componentwise sum. It owns vector addition in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: One sum vector is requested; three additions.
- Shape construction: Inapplicable; no shape is constructed.
- Spatial queries: Inapplicable; no spatial search is used.
- Coupling: Corresponding coordinates couple through binary64 addition.
- Numerical decisions: Binary64 addition in `add.ts`.
- Approximation: No approximation beyond binary64 rounding.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless; fresh vector per call, no cache.
- satisfied: true

# src/math/algebra/AutoMovieGeometryVector3.ts#AutoMovieGeometryVector3.subtract

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`subtract` forwards two vectors to `src/internal/vectors/vector3/subtract.ts#subtract`, returning componentwise difference. It owns vector subtraction in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: One difference vector is requested; three subtractions.
- Shape construction: Inapplicable; no shape is constructed.
- Spatial queries: Inapplicable; no spatial search is used.
- Coupling: Corresponding coordinates couple through binary64 subtraction.
- Numerical decisions: Binary64 subtraction in `subtract.ts`.
- Approximation: No approximation beyond binary64 rounding.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless; fresh vector per call, no cache.
- satisfied: true

# src/math/algebra/AutoMovieGeometryVector3.ts#AutoMovieGeometryVector3.scale

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`scale` forwards a vector and scalar to `src/internal/vectors/vector3/scale.ts#scale`, returning each coordinate multiplied by the scalar. It owns vector scaling in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: One scaled vector is requested; three multiplications.
- Shape construction: Inapplicable; no shape is constructed.
- Spatial queries: Inapplicable; no spatial search is used.
- Coupling: All coordinates share the scalar factor.
- Numerical decisions: Binary64 multiplication in `scale.ts`.
- Approximation: No approximation beyond binary64 rounding.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless; fresh vector per call, no cache.
- satisfied: true

# src/math/algebra/AutoMovieGeometryVector3.ts#AutoMovieGeometryVector3.addScaled

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`addScaled` forwards base, direction and scalar to `src/internal/vectors/vector3/addScaled.ts#addScaled`, returning `a + s*b` with products before sums. It owns scaled displacement addition in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: One displaced point is requested; three products and three sums.
- Shape construction: Inapplicable; no shape is constructed.
- Spatial queries: Inapplicable; no spatial search is used.
- Coupling: Base and scaled-direction coordinates are coupled per component.
- Numerical decisions: Binary64 operations in `addScaled.ts` in the declared evaluation order.
- Approximation: No approximation beyond binary64 rounding.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless; fresh vector per call, no cache.
- satisfied: true

# src/math/algebra/AutoMovieGeometryVector3.ts#AutoMovieGeometryVector3.dot

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`dot` forwards two vectors to `src/internal/vectors/vector3/dot.ts#dot`, returning their dot product. It owns vector dot arithmetic in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: Only the scalar dot product is requested; three products and two sums.
- Shape construction: Inapplicable; no shape is constructed.
- Spatial queries: Inapplicable; no spatial search is used.
- Coupling: Corresponding coordinates couple into one scalar.
- Numerical decisions: Binary64 dot arithmetic in `dot.ts`.
- Approximation: No approximation beyond binary64 rounding.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless; no cache.
- satisfied: true

# src/math/algebra/AutoMovieGeometryVector3.ts#AutoMovieGeometryVector3.cross

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`cross` forwards two vectors to `src/internal/vectors/vector3/cross.ts#cross`, returning the right-handed cross product vector. It owns vector cross arithmetic in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: One cross-product vector is requested; six products and differences.
- Shape construction: Inapplicable; no shape is constructed.
- Spatial queries: Inapplicable; no spatial search is used.
- Coupling: Right-handed orientation couples the X/Y/Z component formulas.
- Numerical decisions: Binary64 cross formula in `cross.ts`.
- Approximation: No approximation beyond binary64 rounding.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless; fresh vector per call, no cache.
- satisfied: true

# src/math/algebra/AutoMovieGeometryVector3.ts#AutoMovieGeometryVector3.crossDifferenceInto

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`crossDifferenceInto` forwards target, origin and two endpoints to `src/internal/vectors/vector3/crossDifferenceInto.ts#crossDifferenceInto`, writing `(a-origin) x (b-origin)` into target after reading all sources. It owns targeted edge-cross writes in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: Only the cross product written into the caller target is requested; differences are read before writing.
- Shape construction: Inapplicable; no shape is constructed.
- Spatial queries: Inapplicable; no spatial search is used.
- Coupling: Origin differs from both endpoints before crossing; aliasing target with any input is supported by pre-reading.
- Numerical decisions: Binary64 arithmetic in `crossDifferenceInto.ts`.
- Approximation: No approximation beyond binary64 rounding.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless; writes only the supplied target, no cache.
- satisfied: true

# src/math/algebra/AutoMovieGeometryVector3.ts#AutoMovieGeometryVector3.length

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`length` forwards a vector to `src/internal/vectors/vector3/length.ts#length`, returning Euclidean length with a scaled norm for extreme values. It owns vector length measurement in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: Only the scalar length is requested; ordinary dot/sqrt or scaled extreme path.
- Shape construction: Inapplicable; no shape is constructed.
- Spatial queries: Inapplicable; no spatial search is used.
- Coupling: Components combine through the shared norm with overflow/underflow scaling.
- Numerical decisions: Binary64 norm path in `length.ts`.
- Approximation: No approximation beyond binary64 rounding; mathematical length may exceed finite range.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless; no cache.
- satisfied: true

# src/math/algebra/AutoMovieGeometryVector3.ts#AutoMovieGeometryVector3.angleBetween

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`angleBetween` forwards two directions to `src/internal/vectors/vector3/angleBetween.ts#angleBetween`, returning the unsigned angle in radians via `atan2(|a x b|, a.b)`. It owns precision-preserving angle measurement in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: One angle is requested; cross norm and dot then atan2.
- Shape construction: Inapplicable; no shape is constructed.
- Spatial queries: Inapplicable; no spatial search is used.
- Coupling: Cross norm and dot are coupled in atan2 so near-parallel/opposite directions keep precision; a zero vector yields 0.
- Numerical decisions: Binary64 cross/dot/atan2 in `angleBetween.ts`.
- Approximation: No approximation beyond binary64 trig rounding.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless; no cache.
- satisfied: true

# src/math/algebra/AutoMovieGeometryVector3.ts#AutoMovieGeometryVector3.distance

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`distance` forwards two points to `src/internal/vectors/vector3/distance.ts#distance`, returning Euclidean distance via subtraction and the shared norm. It owns point distance measurement in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: Only the scalar distance is requested; three differences and a norm.
- Shape construction: Inapplicable; no shape is constructed.
- Spatial queries: Inapplicable; no spatial search is used.
- Coupling: Differences couple through the shared norm/distance implementation.
- Numerical decisions: Binary64 distance in `distance.ts`.
- Approximation: No approximation beyond binary64 rounding.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless; no cache.
- satisfied: true

# src/math/algebra/AutoMovieGeometryVector3.ts#AutoMovieGeometryVector3.normalize

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`normalize` forwards a vector to `src/internal/vectors/vector3/normalize.ts#normalize`, returning a unit vector or fresh zero for zero input, scaling extreme magnitudes first. It owns vector normalization in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: One unit vector is requested; norm and division with max-component scaling for extreme magnitudes.
- Shape construction: Inapplicable; no shape is constructed.
- Spatial queries: Inapplicable; no spatial search is used.
- Coupling: Zero detection, scaling and normalization are coupled; zero input returns fresh zero.
- Numerical decisions: Binary64 scaled norm/division in `normalize.ts`.
- Approximation: No approximation beyond binary64 rounding.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless; fresh vector per call, no cache.
- satisfied: true

# src/math/algebra/AutoMovieGeometryVector3.ts#AutoMovieGeometryVector3.normalizeTuple

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`normalizeTuple` forwards an XYZ tuple to `src/internal/vectors/vector3/normalizeTuple.ts#normalizeTuple`, returning a fresh unit or zero tuple with the same extreme scaling. It owns tuple normalization in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: One unit tuple is requested; same norm/scaling as the vector normalizer.
- Shape construction: Inapplicable; no shape is constructed.
- Spatial queries: Inapplicable; no spatial search is used.
- Coupling: Tuple components are coupled through the shared normalizer; zero yields a fresh zero tuple.
- Numerical decisions: Binary64 scaled norm in `normalizeTuple.ts`.
- Approximation: No approximation beyond binary64 rounding.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless; fresh tuple per call, no cache.
- satisfied: true

# src/math/algebra/AutoMovieGeometryVector3.ts#AutoMovieGeometryVector3.prepareLerp

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`prepareLerp` forwards endpoints to `src/internal/vectors/vector3/prepareLerp.ts#prepareLerp`, snapshotting the segment and returning an affine line reader `from + ratio*delta` with extrapolation. It owns reusable vector line evaluation in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: One reusable segment reader is requested; endpoints/difference snapshotted once, each ratio evaluates one scaled add.
- Shape construction: Inapplicable; no shape is constructed.
- Spatial queries: Inapplicable; no spatial search is used.
- Coupling: Endpoint difference and origin are coupled for every ratio; later endpoint edits are invisible.
- Numerical decisions: Binary64 operations in `prepareLerp.ts`, including possible difference overflow.
- Approximation: No approximation beyond binary64 rounding; extrapolation is allowed.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
The reader snapshots the origin/difference once and reuses them across ratio calls; no global or input-attached cache.
- satisfied: true
