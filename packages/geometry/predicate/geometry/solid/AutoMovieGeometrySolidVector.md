# src/geometry/solid/AutoMovieGeometrySolidVector.ts#AutoMovieGeometrySolidVector.add

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[AutoMovieGeometrySolidVector.add](../../../src/geometry/solid/AutoMovieGeometrySolidVector.ts), through [add.ts](../../../src/internal/vectors/tuple3/add.ts), adds two triples coordinate by coordinate. [Mesh extraction](../../../src/geometry/mesh/AutoMovieGeometryMeshExtract.ts) moves points by offsets with it, and Human adds bones to their joints. It reads two triples and nothing else, so it has no threshold and no rule for a caller.

`src/geometry/solid/AutoMovieGeometrySolidVector.test.ts#computes tuple algebra and honors signed cross product order` compares fixed triples. `src/geometry/solid/AutoMovieGeometrySolidVector.test.ts#keeps the algebraic identities of sums, products and length over 200 pairs` checks that the order of the operands does not matter. Neither has run on this source.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Three additions fill the one tuple that is returned. No shape or mass is computed.
- Shape construction: Not applicable. A sum of points makes no face.
- Spatial queries: Not applicable. Both operands are given.
- Coupling: The coordinates are independent, so nothing is solved.
- Numerical decisions: None. The result is not used as a sign.
- Approximation: None. Each coordinate is the exact sum rounded once.

Fewer than three additions cannot give three sums. An independent review and the package suite are still outstanding.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Three additions cost less than any lookup by six numbers, so the direct evaluation is right. Each call returns a new tuple and keeps nothing, so no edit can leave an old answer behind.

- satisfied: true

# src/geometry/solid/AutoMovieGeometrySolidVector.ts#AutoMovieGeometrySolidVector.sub

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[AutoMovieGeometrySolidVector.sub](../../../src/geometry/solid/AutoMovieGeometrySolidVector.ts), through [sub.ts](../../../src/internal/vectors/tuple3/sub.ts), subtracts the second triple from the first. [measureLoftFacing](../../../src/internal/loft-solid/measureLoftFacing.ts) takes tangents of a loft with it, and Human, Physics and Recovery take directions between their points. It has no threshold.

`src/geometry/solid/AutoMovieGeometrySolidVector.test.ts#computes tuple algebra and honors signed cross product order` fixes the order of the operands. `src/geometry/solid/AutoMovieGeometrySolidVector.test.ts#keeps the algebraic identities of sums, products and length over 200 pairs` checks that exchanging them changes the sign. Neither has run on this source.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Three subtractions fill the returned tuple. No length, shape or mass is computed.
- Shape construction: Not applicable. A difference makes no face.
- Spatial queries: Not applicable. There is one ordered pair.
- Coupling: The coordinates are independent.
- Numerical decisions: None are made here. A rounded difference is zero only where the coordinates are equal, because binary64 keeps subnormal numbers.
- Approximation: None. Each coordinate is the exact difference rounded once, and it is exact where the coordinates lie within a factor of two of each other.

An independent review and the package suite are still outstanding.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Three subtractions cost less than a lookup. Nothing is kept between calls, and neither operand is written.

- satisfied: true

# src/geometry/solid/AutoMovieGeometrySolidVector.ts#AutoMovieGeometrySolidVector.scale

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[AutoMovieGeometrySolidVector.scale](../../../src/geometry/solid/AutoMovieGeometrySolidVector.ts), through [scale.ts](../../../src/internal/vectors/tuple3/scale.ts), multiplies a triple by one factor. [reflectAxisDirection](../../../src/internal/axis-direction/reflectAxisDirection.ts) and the curve kernels use it, and Human lays bones along their directions with it. Any factor is valid, including zero and negative ones.

`src/geometry/solid/AutoMovieGeometrySolidVector.test.ts#computes tuple algebra and honors signed cross product order` compares a fixed product. `src/geometry/solid/AutoMovieGeometrySolidVector.test.ts#keeps the algebraic identities of sums, products and length over 200 pairs` uses both signs of the factor. Neither has run on this source.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Three multiplications fill the returned tuple. A scaling matrix would multiply nine times. No shape or mass is computed.
- Shape construction: Not applicable. No mesh is transformed.
- Spatial queries: Not applicable.
- Coupling: One factor serves three independent coordinates.
- Numerical decisions: None.
- Approximation: None. Each coordinate is the exact product rounded once.

An independent review and the package suite are still outstanding.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Three multiplications cost less than a lookup by four numbers. Nothing is kept between calls, and the vector is not written.

- satisfied: true

# src/geometry/solid/AutoMovieGeometrySolidVector.ts#AutoMovieGeometrySolidVector.combine

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[AutoMovieGeometrySolidVector.combine](../../../src/geometry/solid/AutoMovieGeometrySolidVector.ts), through [combine.ts](../../../src/internal/vectors/tuple3/combine.ts), sums weighted triples in the order given. Human draws profiles and mixes directions with it. The weights belong to the caller. They need not be positive or sum to one, and no terms give the zero vector.

`src/geometry/solid/AutoMovieGeometrySolidVector.test.ts#computes tuple algebra and honors signed cross product order` checks two terms and none. `src/geometry/solid/AutoMovieGeometrySolidVector.test.ts#solves non-symmetric and pivoted systems and reports singular rows` checks a combination at three scales. Neither has run on this source.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: For n terms there are 3n products and 3n additions into one returned tuple. Scaling each term first and adding the results would allocate n more tuples. No shape or mass is computed.
- Shape construction: Not applicable.
- Spatial queries: Not applicable. Every term counts, also one that repeats a place.
- Coupling: Weights are given, so nothing is solved. One pass serves the three sums.
- Numerical decisions: None.
- Approximation: None is fitted. To first order each coordinate is off by at most n u times the sum of its absolute products, where u is 2^-53. Terms that cancel keep that absolute bound and can lose relative accuracy.

An independent review and the package suite are still outstanding.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The list is read once and not written. The result is new, so changing a weight needs a new call and invalidates nothing.

- satisfied: true

# src/geometry/solid/AutoMovieGeometrySolidVector.ts#AutoMovieGeometrySolidVector.dot

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[AutoMovieGeometrySolidVector.dot](../../../src/geometry/solid/AutoMovieGeometrySolidVector.ts), through [dot.ts](../../../src/internal/vectors/tuple3/dot.ts), returns the inner product of two triples. [reflectAcrossPlane](../../../src/internal/loft-solid/reflectAcrossPlane.ts) and the [implicit projection](../../../src/internal/curve/engineCurve/evaluateImplicitProjection64.ts) of curves use it. The unit of the result is the product of both input units.

`src/geometry/solid/AutoMovieGeometrySolidVector.test.ts#computes tuple algebra and honors signed cross product order` compares a fixed value. `src/geometry/solid/AutoMovieGeometrySolidVector.test.ts#keeps the algebraic identities of sums, products and length over 200 pairs` checks symmetry, scaling and Lagrange's identity. Neither has run on this source.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Three products and two additions return one number without a tuple between them. No shape or mass is computed.
- Shape construction: Not applicable.
- Spatial queries: Not applicable.
- Coupling: Nothing is solved or normalized.
- Numerical decisions: None are made here. Close to zero the rounded sign can be wrong, so this value does not certify a side.
- Approximation: None is fitted. To first order the value is off by at most 3u times the sum of the absolute products, where u is 2^-53.

An independent review and the package suite are still outstanding.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Five operations cost less than a lookup. Nothing is kept, so a changed vector only needs a new call.

- satisfied: true

# src/geometry/solid/AutoMovieGeometrySolidVector.ts#AutoMovieGeometrySolidVector.cross

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[AutoMovieGeometrySolidVector.cross](../../../src/geometry/solid/AutoMovieGeometrySolidVector.ts), through [cross.ts](../../../src/internal/vectors/tuple3/cross.ts), returns the right-handed product of two triples. [measureLoftFacing](../../../src/internal/loft-solid/measureLoftFacing.ts) takes loft normals from it, and the [atlas plan](../../../src/internal/curve/engineCurve/bicubicAtlasPlan64.ts) offers it as a callback. Direction and length are both kept, so a caller can read an area from it.

`src/geometry/solid/AutoMovieGeometrySolidVector.test.ts#computes tuple algebra and honors signed cross product order` fixes the hand. `src/geometry/solid/AutoMovieGeometrySolidVector.test.ts#keeps the algebraic identities of sums, products and length over 200 pairs` checks the exchange of operands and the right angle to both. Neither has run on this source.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Six products and three differences fill the returned tuple. No length is taken and no shape or mass is computed.
- Shape construction: Not applicable. The vector can orient a face but makes none.
- Spatial queries: Not applicable.
- Coupling: Each coordinate is one two by two minor, so nothing is solved.
- Numerical decisions: None are made here. For nearly parallel operands a coordinate can round to zero or change its sign, so it does not certify an orientation.
- Approximation: None is fitted. To first order each coordinate is off by at most 2u times the sum of its two absolute products, where u is 2^-53.

An independent review and the package suite are still outstanding.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Nine operations cost less than a lookup by six numbers. Each call returns a new tuple and writes no operand.

- satisfied: true

# src/geometry/solid/AutoMovieGeometrySolidVector.ts#AutoMovieGeometrySolidVector.rotate

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[AutoMovieGeometrySolidVector.rotate](../../../src/geometry/solid/AutoMovieGeometrySolidVector.ts), through [rotate.ts](../../../src/internal/vectors/tuple3/rotate.ts), turns a vector about a unit axis by an angle in radians. Human turns limb frames with it. The axis must have unit length, as its documentation states, and is not normalized again.

`src/internal/vectors/tuple3/rotate.test.ts#turns +X to +Y by a right-handed quarter turn about +Z` fixes the hand. `src/internal/vectors/tuple3/rotate.test.ts#permutes the axes by a third of a turn about the diagonal` uses an oblique axis. Neither has run on this source.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: One cross product, one dot product and one sine and cosine pair serve all coordinates. A rotation matrix would add nine entries that only one vector uses. No shape or mass is computed.
- Shape construction: Not applicable. One vector is turned and no surface.
- Spatial queries: Not applicable. The axis is given.
- Coupling: Rodrigues' formula splits the vector along and across the axis in closed form.
- Numerical decisions: None. [writeSineCosine](../../../src/internal/binary64/binary64Operations/writeSineCosine.ts) reduces the angle once for both values, so sine and cosine belong to the same quadrant.
- Approximation: None is fitted here. No turn gives a sine of zero and a cosine of one, so the vector returns unchanged. Otherwise the error is a fixed number of roundings of numbers no larger than twice the vector, plus the error of the sine kernel. An axis that is not of unit length scales the part along it by the square of its length.

`src/geometry/solid/AutoMovieGeometrySolidVector.test.ts#rotates by Rodrigues' formula, exactly at no turn and not at all along the axis` checks no turn, both directions and a vector on the axis. An independent review and the package suite are still outstanding.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The sine and cosine pass through one module buffer. Both are copied into the call of [rotateWithSineCosine](../../../src/internal/vectors/tuple3/rotateWithSineCosine.ts) before that reads the vector, so a nested call cannot change them and the buffer never carries an answer between calls. A caller that turns many vectors by one angle uses that kernel with its own pair, as the [jointed path](../../../src/internal/surface-frame/engineViewJointedPath/create.ts) does.

- satisfied: true

# src/geometry/solid/AutoMovieGeometrySolidVector.ts#AutoMovieGeometrySolidVector.sum

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[AutoMovieGeometrySolidVector.sum](../../../src/geometry/solid/AutoMovieGeometrySolidVector.ts), through [sum.ts](../../../src/internal/vectors/tuple3/sum.ts), adds any number of triples in the order given. No arguments give the zero vector. It is part of the public SDK and no production package calls it.

`src/geometry/solid/AutoMovieGeometrySolidVector.test.ts#computes tuple algebra and honors signed cross product order` checks none and three vectors. It has not run on this source.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: For n vectors there are 3n additions into one returned tuple. The weighted form would multiply 3n times more. No shape or mass is computed.
- Shape construction: Not applicable.
- Spatial queries: Not applicable. A vector that is given twice counts twice.
- Coupling: Nothing is solved.
- Numerical decisions: None.
- Approximation: None is fitted. To first order each coordinate is off by at most (n - 1) u times the sum of its absolute values, where u is 2^-53. The first addition to zero is exact.

An independent review and the package suite are still outstanding.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The vectors are read once and not written, and the result is new. Nothing is kept that an edit could make wrong.

- satisfied: true

# src/geometry/solid/AutoMovieGeometrySolidVector.ts#AutoMovieGeometrySolidVector.distance

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[AutoMovieGeometrySolidVector.distance](../../../src/geometry/solid/AutoMovieGeometrySolidVector.ts), through [distance.ts](../../../src/internal/vectors/tuple3/distance.ts), returns the Euclidean distance of two points in their own unit. [measureLoftFacing](../../../src/internal/loft-solid/measureLoftFacing.ts) uses it for the curvature of a loft, and Human code for its own lengths. It has no threshold.

`src/geometry/solid/AutoMovieGeometrySolidVector.test.ts#computes tuple algebra and honors signed cross product order` checks a triple of whole numbers. `src/geometry/solid/AutoMovieGeometrySolidVector.test.ts#solves non-symmetric and pivoted systems and reports singular rows` checks three scales. Neither has run on this source.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Three differences go straight into one length. Subtracting first and measuring afterwards would allocate a tuple. No shape or mass is computed.
- Shape construction: Not applicable. No segment is made.
- Spatial queries: Not applicable. There is one pair and no search.
- Coupling: Nothing is solved.
- Numerical decisions: None. The distance is zero only for equal points, because a difference of unequal numbers never rounds to zero.
- Approximation: None is fitted. Each difference is rounded once, and [hypotBinary64](../../../src/internal/binary64/binary64Operations/hypotBinary64.ts) stays below three units in the last place of the length of those differences. It scales by a power of two, so squares neither overflow nor vanish.

An independent review and the package suite are still outstanding.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

One square root costs less than a lookup by six numbers. Neither point is written and nothing is kept.

- satisfied: true

# src/geometry/solid/AutoMovieGeometrySolidVector.ts#AutoMovieGeometrySolidVector.norm

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[AutoMovieGeometrySolidVector.norm](../../../src/geometry/solid/AutoMovieGeometrySolidVector.ts), through [norm.ts](../../../src/internal/vectors/tuple3/norm.ts), returns the Euclidean length of a triple in its own unit. The [atlas plan](../../../src/internal/curve/engineCurve/bicubicAtlasPlan64.ts) offers it as a callback, and Recovery measures the faces of its charts with it.

`src/geometry/solid/AutoMovieGeometrySolidVector.test.ts#keeps the algebraic identities of sums, products and length over 200 pairs` compares the square of the length with the inner product. `src/geometry/surface/IAutoMovieBicubicAtlasPlan64.test.ts#IResult.norm and IResult.cross stay accurate across extreme scales, preserve raw units, and reuse the prepared plan across probes` uses lengths from 1e-200 to 1e200. Neither has run on this source.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: One square root returns the length. No unit vector, shape or mass is computed.
- Shape construction: Not applicable.
- Spatial queries: Not applicable.
- Coupling: The coordinates meet only in one sum of squares.
- Numerical decisions: None. The length is zero only for the zero vector, because small coordinates are scaled up before they are squared.
- Approximation: None is fitted. [hypotBinary64](../../../src/internal/binary64/binary64Operations/hypotBinary64.ts) stays below three units in the last place. A length beyond the range of binary64 is infinity.

An independent review and the package suite are still outstanding.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The length follows from the three coordinates alone. Nothing is kept between calls, and the vector is not written.

- satisfied: true

# src/geometry/solid/AutoMovieGeometrySolidVector.ts#AutoMovieGeometrySolidVector.unit

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[AutoMovieGeometrySolidVector.unit](../../../src/geometry/solid/AutoMovieGeometrySolidVector.ts), through [unit.ts](../../../src/internal/vectors/tuple3/unit.ts), returns the direction of a triple, or null for the zero triple. Loft normals, reflection planes and Human frames use it, and each caller decides what a missing direction means. Only the exact zero vector has no direction. There is no smallest length.

`src/geometry/solid/AutoMovieGeometrySolidVector.test.ts#normalizes three finite components even when their length overflows` checks the smallest and the largest numbers. `src/internal/vectors/tuple3/unit.test.ts#normalizes subnormal and huge tuples and refuses zero` checks the kernel. Neither has run on this source.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: A zero vector returns before the square root. Any other needs one length and three divisions. No shape or mass is computed.
- Shape construction: Not applicable.
- Spatial queries: Not applicable.
- Coupling: One length serves all coordinates, so nothing is fitted.
- Numerical decisions: The comparison with zero is exact. Below 2^-511 and above 2^511 all coordinates are first multiplied by one power of two, which keeps the direction. Scaling down can only lose bits of coordinates that are far below the rounding of the largest one.
- Approximation: None is fitted. Each coordinate carries the error of the length, below three units in the last place, and one division.

An independent review and the package suite are still outstanding.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

One square root costs less than a lookup. Each call returns a new tuple and keeps no basis.

- satisfied: true

# src/geometry/solid/AutoMovieGeometrySolidVector.ts#AutoMovieGeometrySolidVector.prepareSolve3

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[AutoMovieGeometrySolidVector.prepareSolve3](../../../src/geometry/solid/AutoMovieGeometrySolidVector.ts), through [prepareSolve3.ts](../../../src/internal/vectors/tuple3/prepareSolve3.ts), prepares three fixed columns for any number of right-hand sides. Human reads hair roots in the frame of a posed patch with it and drops a collapsed frame when the answer is null.

The limit for null follows from the columns: the determinant must exceed its own rounding. The rounding counts the operations of [eight nested frames](../../../src/internal/scalar-arithmetic/NESTED_COORDINATE_OPERATIONS.ts) and grows with the lengths of the columns, so it holds in any unit.

`src/internal/vectors/tuple3/prepareSolve3.test.ts#one basis serves positions and normals without reading its columns again` and `src/internal/vectors/tuple3/prepareSolve3.test.ts#the determinant decides whether any right-hand side can be solved` check use and refusal. Neither has run on this source.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: One determinant and nine cofactors serve q right-hand sides, each with three dot products and three divisions. Separate solves would prepare q times. No shape or mass is computed.
- Shape construction: Not applicable.
- Spatial queries: Not applicable.
- Coupling: The columns couple three unknowns, and Cramer's rule gives them in closed form. There is no iteration and no stopping limit.
- Numerical decisions: Null means that the determinant is not above its own rounding. It does not prove coplanar columns, and the documentation says so. Rows and columns with a largest entry below 2^-250 or above 2^250 are scaled by powers of two first, so the determinant neither overflows nor vanishes.
- Approximation: None is fitted. The documentation gives no bound for the error of a solution, because that grows with the condition of the columns. A caller that needs one bounds it from its own data. [prepareFabricCurvature](../../../../physics/src/internal/garment-fabric/prepareFabricCurvature.ts) limits the gain of its inverse that way.

`src/internal/vectors/tuple3/prepareSolve3.test.ts#equilibrates mixed extreme column scales without determinant overflow or underflow` checks the scaled branch. An independent review and the package suite are still outstanding.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The returned function holds its own numbers and reads no column again. Changing a column therefore leaves a prepared solver on the old system, and a new preparation serves the new one. The caller owns the solver, and Geometry keeps nothing.

`src/internal/vectors/tuple3/prepareSolve3.test.ts#one basis serves positions and normals without reading its columns again` counts nine reads for two right-hand sides.

- satisfied: true

# src/geometry/solid/AutoMovieGeometrySolidVector.ts#AutoMovieGeometrySolidVector.solve3

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[AutoMovieGeometrySolidVector.solve3](../../../src/geometry/solid/AutoMovieGeometrySolidVector.ts), through [solve3.ts](../../../src/internal/vectors/tuple3/solve3.ts), solves one system given by its columns. Physics inverts curvature stencils of cloth with it. Inside Geometry the same kernel serves [model impacts](../../../src/internal/model-runtime/modelImpact.ts) and [joint values](../../../src/internal/rig-pose/prepareJointValues.ts). It is `prepareSolve3` with one right-hand side, so both answer null for the same columns.

`src/internal/vectors/tuple3/solve3.test.ts#solves a system given by columns` and `src/internal/vectors/tuple3/solve3.test.ts#refuses coplanar columns` check both outcomes. Neither has run on this source.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: One preparation and one right-hand side. Refused columns return before the cofactors that only a solution needs. No shape or mass is computed.
- Shape construction: Not applicable.
- Spatial queries: Not applicable.
- Coupling: Cramer's rule gives the three unknowns in closed form from one determinant.
- Numerical decisions: Null means that the determinant is not above its own rounding, taken from the lengths of the columns. The documentation names coplanar columns and columns too near to that.
- Approximation: None is fitted. The error of a solution grows with the condition of the columns and has no promised bound.

`src/geometry/solid/AutoMovieGeometrySolidVector.test.ts#solves non-symmetric and pivoted systems and reports singular rows` compares a nonsymmetric solution at three scales. `src/internal/vectors/tuple3/solve3.test.ts#refuses a determinant that rounding leaves of zero` checks the limit. An independent review and the package suite are still outstanding.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

One system is prepared and used once, and nothing remains afterwards. A caller with several right-hand sides has `prepareSolve3`.

- satisfied: true

# src/geometry/solid/AutoMovieGeometrySolidVector.ts#AutoMovieGeometrySolidVector.solve2

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[AutoMovieGeometrySolidVector.solve2](../../../src/geometry/solid/AutoMovieGeometrySolidVector.ts), through [solve2.ts](../../../src/internal/vectors/tuple3/solve2.ts), solves a general system of two equations given by rows. It is part of the public SDK and no production package calls it. The limit for null follows from the entries, each counted as a dot product of nested coordinates, and holds in any unit.

`src/internal/vectors/tuple3/solve2.test.ts#solves a general 2 by 2 system` and `src/internal/vectors/tuple3/solve2.test.ts#refuses a singular matrix` check both outcomes. Neither has run on this source.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: One determinant and two numerators. A zero row or a refused determinant returns before the numerators. No shape or mass is computed.
- Shape construction: Not applicable.
- Spatial queries: Not applicable.
- Coupling: Cramer's rule gives both unknowns in closed form. There is no iteration.
- Numerical decisions: Null means that the determinant is not above its own rounding, taken from the two absolute products. Rows and columns outside 2^-250 to 2^250 are scaled by powers of two first. Each unknown scales only the terms that it reads, so a huge unrelated entry cannot erase a small one.
- Approximation: None is fitted. The error of a solution grows with the condition of the matrix and has no promised bound.

`src/internal/vectors/tuple3/solve2.test.ts#refuses a determinant that rounding leaves of zero, in any unit` checks the limit. `src/internal/vectors/tuple3/solve2.test.ts#equilibrates extreme-scale systems without determinant underflow or overflow` checks the scaled branch. An independent review and the package suite are still outstanding.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The solve takes about ten operations, so there is nothing worth preparing. Scales are local to the call, no input is written and nothing is kept.

- satisfied: true
