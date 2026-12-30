# src/geometry/solid/AutoMovieGeometrySolidVector.ts#AutoMovieGeometrySolidVector.add

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[AutoMovieGeometrySolidVector.add](../../../src/geometry/solid/AutoMovieGeometrySolidVector.ts), through [add.ts](../../../src/internal/vectors/tuple3/add.ts), translates an origin by a displacement or adds two directions. The tuple alias addTuple forwards the ordered coordinates unchanged.

[AutoMovieGeometrySolidVector.test.ts](../../../src/geometry/solid/AutoMovieGeometrySolidVector.test.ts) covers explicit triples and 200 commutations. Check signed zeros and each independent component. Earlier CI results do not establish current behavior.

The current changes remain unverified. Independent controls and affected consumer suites remain unverified for this page.

Related assertions appear in `src/geometry/solid/AutoMovieGeometrySolidVector.test.ts#computes tuple algebra and honors signed cross product order`.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Three additions produce the whole tuple with zero shape builds or mass sums.
- Shape construction: Translation alone introduces no faces.
- Spatial queries: There is no point-set query between two operands.
- Coupling: Each coordinate is independent. No coupled solve is needed.
- Numerical decisions: Each scalar addition rounds once under the declared representable-input contract. No exact admission sign is claimed.
- Approximation: Compare with independently rounded dyadic sums. A commutation check alone cannot detect a missing coordinate.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

One fresh tuple permits independent writes. A lookup would need all six inputs. Restore a changed component and compare with a new translation.

- satisfied: false

# src/geometry/solid/AutoMovieGeometrySolidVector.ts#AutoMovieGeometrySolidVector.sub

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[AutoMovieGeometrySolidVector.sub](../../../src/geometry/solid/AutoMovieGeometrySolidVector.ts), through [sub.ts](../../../src/internal/vectors/tuple3/sub.ts), forms ordered displacements for segment tangents and reflection normals using subTuple.

[AutoMovieGeometrySolidVector.test.ts](../../../src/geometry/solid/AutoMovieGeometrySolidVector.test.ts) covers explicit triples and 200 antisymmetry cases. Compare known offsets with the same common translation. Earlier CI results do not establish current behavior.

Related assertions appear in `src/geometry/solid/AutoMovieGeometrySolidVector.test.ts#computes tuple algebra and honors signed cross product order`.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Three subtractions give a fresh difference without computing length, shape or mass.
- Shape construction: The difference does not construct a segment mesh.
- Spatial queries: There is one ordered pair and no candidate search.
- Coupling: Components do not share a solve. The first operand fixes the sign.
- Numerical decisions: Check exact zero and reversed operands where differences fit. This vector is not an orientation predicate.
- Approximation: Use an independently rounded difference per coordinate, including small separations on translated inputs.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

No difference persists across calls. Changing just the second point must reverse the corresponding increment. Compare undo with the original tuple.

- satisfied: false

# src/geometry/solid/AutoMovieGeometrySolidVector.ts#AutoMovieGeometrySolidVector.scale

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[AutoMovieGeometrySolidVector.scale](../../../src/geometry/solid/AutoMovieGeometrySolidVector.ts), through [scale.ts](../../../src/internal/vectors/tuple3/scale.ts), multiplies a vector by one factor for offsets and normalized directions through scaleTuple.

[AutoMovieGeometrySolidVector.test.ts](../../../src/geometry/solid/AutoMovieGeometrySolidVector.test.ts) covers concrete products and bilinearity. Compare negative and zero factors and isolated axes. Earlier CI results do not establish current behavior.

Related assertions appear in `src/geometry/solid/AutoMovieGeometrySolidVector.test.ts#computes tuple algebra and honors signed cross product order`.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Three multiplications cost no geometry builds or mass work. A matrix implementation would introduce six zero products.
- Shape construction: Scaling a vector creates no transformed mesh.
- Spatial queries: A scalar factor needs no spatial index.
- Coupling: The same factor applies independently to each coordinate.
- Numerical decisions: Compare every rounded product including the sign of zero. No exact predicate is required.
- Approximation: The operation is direct multiplication without a fitted scale. Check error in the resulting displacement at its consumer.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The factor and three coordinates are cheaper to evaluate than to key. Change and restore a factor while retaining the prior returned tuple.

- satisfied: false

# src/geometry/solid/AutoMovieGeometrySolidVector.ts#AutoMovieGeometrySolidVector.combine

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[AutoMovieGeometrySolidVector.combine](../../../src/geometry/solid/AutoMovieGeometrySolidVector.ts), through [combine.ts](../../../src/internal/vectors/tuple3/combine.ts), accumulates weighted triples for interpolation and blended directions in caller order through combineTuple.

[AutoMovieGeometrySolidVector.test.ts](../../../src/geometry/solid/AutoMovieGeometrySolidVector.test.ts) covers empty and multi-term combinations over several scales. Include cancelling weights and repeated vectors. Earlier CI results do not establish current behavior.

Related assertions appear in `src/geometry/solid/AutoMovieGeometrySolidVector.test.ts#computes tuple algebra and honors signed cross product order`.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: For n terms perform 3n products and additions with one output tuple. A map then sum control allocates n scaled intermediates. No mesh or mass is requested.
- Shape construction: The weighted coordinates do not create faces or joins.
- Spatial queries: All ordered terms matter. Spatial pruning cannot discard a repeated position with another weight.
- Coupling: The three accumulators share the term loop. Weights are supplied so no fitting solve remains.
- Numerical decisions: Preserve summation order and the empty zero tuple. An exact sign decision is outside this computation.
- Approximation: Compare to an independent scalar fold in the same order and bound cancellation against the sum of absolute products.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

No term survives the fold. Alter a weight and restore it before comparing with a new list, including duplicate entries.

- satisfied: false

# src/geometry/solid/AutoMovieGeometrySolidVector.ts#AutoMovieGeometrySolidVector.dot

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[AutoMovieGeometrySolidVector.dot](../../../src/geometry/solid/AutoMovieGeometrySolidVector.ts), through [dot.ts](../../../src/internal/vectors/tuple3/dot.ts), returns the inner product used by projection and Householder reflection through dotTuple.

[AutoMovieGeometrySolidVector.test.ts](../../../src/geometry/solid/AutoMovieGeometrySolidVector.test.ts) covers symmetry, orthogonality and the Lagrange identity. Check nonorthogonal triples as well. Earlier CI results do not establish current behavior.

Related assertions appear in `src/geometry/solid/AutoMovieGeometrySolidVector.test.ts#computes tuple algebra and honors signed cross product order` and `src/geometry/solid/AutoMovieGeometrySolidVector.test.ts#keeps the algebraic identities of sums, products and length over 200 pairs`.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Three products and two additions return one scalar with no tuple intermediates, geometry or mass.
- Shape construction: An inner product is independent of any constructed face.
- Spatial queries: There is no witness or box to search.
- Coupling: The products share an ordered sum. No normalization or linear solve is required.
- Numerical decisions: Near cancellation the rounded sign is unsuitable for certified topology decisions. Compare with a dyadic reference under the documented input range.
- Approximation: No fitted cosine is involved. Check absolute error relative to the three product magnitudes.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The caller may pass an already computed squared length to reflect. Editing either vector invalidates the scalar. Compare undo with direct multiplication.

- satisfied: false

# src/geometry/solid/AutoMovieGeometrySolidVector.ts#AutoMovieGeometrySolidVector.cross

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[AutoMovieGeometrySolidVector.cross](../../../src/geometry/solid/AutoMovieGeometrySolidVector.ts), through [cross.ts](../../../src/internal/vectors/tuple3/cross.ts), computes ordered right-handed minors for frame normals and angular derivatives through crossTuple.

[AutoMovieGeometrySolidVector.test.ts](../../../src/geometry/solid/AutoMovieGeometrySolidVector.test.ts) covers signed order, reversal, orthogonality and the Lagrange identity. Include parallel input and an oblique basis. Earlier CI results do not establish current behavior.

Related assertions appear in `src/geometry/solid/AutoMovieGeometrySolidVector.test.ts#computes tuple algebra and honors signed cross product order` and `src/geometry/solid/AutoMovieGeometrySolidVector.test.ts#keeps the algebraic identities of sums, products and length over 200 pairs`.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Six products and three differences yield one triple. Omit normalization, mesh generation and mass aggregation.
- Shape construction: The vector can orient a face but creates no triangles.
- Spatial queries: Operands explicitly identify the spanning directions. No feature search applies.
- Coupling: Each coordinate is one minor. A determinant solve would add no requested result.
- Numerical decisions: Compare each minor with exact products near parallelism. The public arithmetic result alone cannot certify face area.
- Approximation: Use the right-handed basis law, retaining magnitude and sign. No interpolation or fitted normal applies.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

No operand or result is kept by the helper. Swapping the inputs and restoring them must preserve the original independent result.

- satisfied: false

# src/geometry/solid/AutoMovieGeometrySolidVector.ts#AutoMovieGeometrySolidVector.rotate

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[AutoMovieGeometrySolidVector.rotate](../../../src/geometry/solid/AutoMovieGeometrySolidVector.ts), through [rotate.ts](../../../src/internal/vectors/tuple3/rotate.ts), turns an offset or a frame axis about a unit vector in radians using rotateTuple.

[AutoMovieGeometrySolidVector.test.ts](../../../src/geometry/solid/AutoMovieGeometrySolidVector.test.ts) covers zero angle, signed quarter turns, axial invariance and oblique turns. Compare against a rotation matrix. Earlier CI results do not establish current behavior.

Related assertions appear in `src/geometry/solid/AutoMovieGeometrySolidVector.test.ts#rotates by Rodrigues' formula, exactly at no turn and not at all along the axis`.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: One sine, one cosine, one cross and one dot serve all components. No mesh or mass is required.
- Shape construction: The rotation applies to one vector. It needs no rotated surface.
- Spatial queries: The axis is given, so no spatial search is needed.
- Coupling: Rodrigues combines axial and perpendicular components analytically. Compare with a quaternion sandwich on identical inputs.
- Numerical decisions: [writeSineCosine](../../../src/internal/binary64/binary64Operations/writeSineCosine.ts) supplies both signed values after a single argument reduction. [rotateWithSineCosine](../../../src/internal/vectors/tuple3/rotateWithSineCosine.ts) receives both scalars before any further input reads, so nested calls cannot overwrite the pair. The result carries no certified orientation sign.
- Approximation: Check full basis rotation and displacement at the original reference extent, including an axial vector and opposite angles.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The helper shares trigonometric values within the call. Changing angle or axis and restoring it must reproduce fresh results without retaining caller data.

- satisfied: false

# src/geometry/solid/AutoMovieGeometrySolidVector.ts#AutoMovieGeometrySolidVector.sum

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[AutoMovieGeometrySolidVector.sum](../../../src/geometry/solid/AutoMovieGeometrySolidVector.ts), through [sum.ts](../../../src/internal/vectors/tuple3/sum.ts), adds any number of triples in argument order through sumTuple without assigning weights.

[AutoMovieGeometrySolidVector.test.ts](../../../src/geometry/solid/AutoMovieGeometrySolidVector.test.ts) covers empty and multiple inputs. Compare repeated operands and order-sensitive cancellation. Earlier CI results do not establish current behavior.

Related assertions appear in `src/geometry/solid/AutoMovieGeometrySolidVector.test.ts#computes tuple algebra and honors signed cross product order`.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: One accumulator takes 3n additions and zero scalar products versus 3n extra multiplications for a weighted fold. No shape or mass work applies.
- Shape construction: No tessellation or face ownership is involved.
- Spatial queries: Every occurrence contributes, even when two input references coincide.
- Coupling: Each component follows the declared order with zero initial value. The terms have no unknown coefficients.
- Numerical decisions: Check the empty case and binary64 rounding after each ordered term. Do not use a reordered reduction as the only control.
- Approximation: Compare to a scalar fold and exact sums with accumulated rounding accounted for. There is no fitted path.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The return tuple is independent of the rest arguments. Insert a term, restore the original order and compare with fresh arrays.

- satisfied: false

# src/geometry/solid/AutoMovieGeometrySolidVector.ts#AutoMovieGeometrySolidVector.distance

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[AutoMovieGeometrySolidVector.distance](../../../src/geometry/solid/AutoMovieGeometrySolidVector.ts), through [distance.ts](../../../src/internal/vectors/tuple3/distance.ts), returns the Euclidean separation of two supplied points, including a slit witness and its query, through distanceTuple.

[AutoMovieGeometrySolidVector.test.ts](../../../src/geometry/solid/AutoMovieGeometrySolidVector.test.ts) covers scaled triples. Compare the point pair with an independent right triangle and coincident points. Earlier CI results do not establish current behavior.

Related assertions appear in `src/geometry/solid/AutoMovieGeometrySolidVector.test.ts#computes tuple algebra and honors signed cross product order`.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Three scalar differences feed one hypotBinary64 call. A subtract-then-norm control needs an extra tuple. No shape or mass is requested.
- Shape construction: Distance between explicit points needs no segment mesh.
- Spatial queries: There is one point pair, no nearest search or boundary tie.
- Coupling: The length couples the three components only through their scaled sum of squares.
- Numerical decisions: Check underflow and overflow scaling in hypotBinary64. The result supplies a magnitude, not an exact radius comparison.
- Approximation: Compare against a high-precision square root including subtraction error. The helper documents a three-ulp length allowance.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Direct evaluation avoids indexing two points. Move one endpoint and restore it, retaining no previous witness.

- satisfied: false

# src/geometry/solid/AutoMovieGeometrySolidVector.ts#AutoMovieGeometrySolidVector.norm

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[AutoMovieGeometrySolidVector.norm](../../../src/geometry/solid/AutoMovieGeometrySolidVector.ts), through [norm.ts](../../../src/internal/vectors/tuple3/norm.ts), measures the magnitude of a direction or derivative through normTuple and hypotBinary64.

[AutoMovieGeometrySolidVector.test.ts](../../../src/geometry/solid/AutoMovieGeometrySolidVector.test.ts) covers 200 vector pairs and the squared-length identity. Include an axis whose direct square overflows. Earlier CI results do not establish current behavior.

Related assertions appear in `src/geometry/solid/AutoMovieGeometrySolidVector.test.ts#computes tuple algebra and honors signed cross product order`.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: One length call consumes a triple without a second dot product or normalization. There is no shape or mass build.
- Shape construction: A length provides no surface samples.
- Spatial queries: Three input components require no spatial traversal.
- Coupling: The largest magnitude selects a common power-of-two scale before the square root.
- Numerical decisions: Check zero and both scaling thresholds with an independent scaled reference. Length alone is insufficient to certify degeneracy.
- Approximation: Compare against the exact sum of squares followed by a high-precision square root, allowing the documented three ulps of the length kernel.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Pass the computed norm directly to the axis unit operation when both are requested. A changed derivative requires another norm. Undo should reproduce the direct length.

- satisfied: false

# src/geometry/solid/AutoMovieGeometrySolidVector.ts#AutoMovieGeometrySolidVector.unit

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[AutoMovieGeometrySolidVector.unit](../../../src/geometry/solid/AutoMovieGeometrySolidVector.ts), through [unit.ts](../../../src/internal/vectors/tuple3/unit.ts), normalizes any nonzero finite direction for a rotation or reflection axis. unitTuple returns null for the zero triple.

[AutoMovieGeometrySolidVector.test.ts](../../../src/geometry/solid/AutoMovieGeometrySolidVector.test.ts) covers multiple scales and the zero vector. Compare very large and subnormal axes to their scaled counterparts. Earlier CI results do not establish current behavior.

Related assertions appear in `src/geometry/solid/AutoMovieGeometrySolidVector.test.ts#normalizes three finite components even when their length overflows` and `src/geometry/solid/AutoMovieGeometrySolidVector.test.ts#computes tuple algebra and honors signed cross product order`.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Inspect the maximum once. A zero vector skips the length. A nonzero one needs one norm and no geometry or mass calculation.
- Shape construction: Only a unit direction is produced. No shape is rotated.
- Spatial queries: Direction is prescribed without a nearest-axis query.
- Coupling: Scale all components equally before computing their common length. Divide each by that length instead of fitting a unit vector.
- Numerical decisions: Exact coordinate zero determines null. Inspect the power-of-two scaling guards on either side and check orientation for negative axes.
- Approximation: Check angular agreement and unit length independently. A direction does not fix twist.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The helper owns no prepared basis. Compare a scaled copy and a restored original while retaining the previous returned tuple independently.

- satisfied: false

# src/geometry/solid/AutoMovieGeometrySolidVector.ts#AutoMovieGeometrySolidVector.prepareSolve3

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[AutoMovieGeometrySolidVector.prepareSolve3](../../../src/geometry/solid/AutoMovieGeometrySolidVector.ts), through [prepareSolve3.ts](../../../src/internal/vectors/tuple3/prepareSolve3.ts), prepares a fixed three-column system for multiple right-hand sides. A numerically unresolved determinant gives null.

[AutoMovieGeometrySolidVector.test.ts](../../../src/geometry/solid/AutoMovieGeometrySolidVector.test.ts) exercises preparation indirectly through solve3. The prepared solve cases below call the retained solver directly. Earlier CI results do not establish current behavior.

`src/internal/vectors/tuple3/prepareSolve3.test.ts#one basis serves positions and normals without reading its columns again` counts nine column reads across two right-hand sides. `src/internal/vectors/tuple3/prepareSolve3.test.ts#equilibrates mixed extreme column scales without determinant overflow or underflow` checks the mixed-scale solve.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: For q right-hand sides prepare one determinant and three cofactor rows instead of q preparations. No shape or mass is involved.
- Shape construction: This is a linear operator, without mesh construction.
- Spatial queries: The three columns are supplied without a search.
- Coupling: The full matrix couples three unknowns. Ordinary columns share cofactors. Extreme scales use row and column power-of-two equilibration with column-first recovery.
- Numerical decisions: Compare refusal with the stated determinant rounding bound and independently computed rank near dependence. A refusal does not prove exact coplanarity.
- Approximation: Check residuals in the original unscaled equations and compare with independent solutions. This is a direct solve with no iterative stopping threshold.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The returned closure owns scalar coefficients and scales. Mutate a source column and compare the retained solver with the old system and a fresh solver with the edited one. Undo must restore both answers and refusals.

- satisfied: false

# src/geometry/solid/AutoMovieGeometrySolidVector.ts#AutoMovieGeometrySolidVector.solve3

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[AutoMovieGeometrySolidVector.solve3](../../../src/geometry/solid/AutoMovieGeometrySolidVector.ts), through [solve3.ts](../../../src/internal/vectors/tuple3/solve3.ts), solves one three-column system through the same preparation as the reusable solver, including its null branch.

[AutoMovieGeometrySolidVector.test.ts](../../../src/geometry/solid/AutoMovieGeometrySolidVector.test.ts) covers nonsymmetric and singular matrices at several scales. Compare original equations and rejected near-dependent systems. Earlier CI results do not establish current behavior.

Related assertions appear in `src/geometry/solid/AutoMovieGeometrySolidVector.test.ts#solves non-symmetric and pivoted systems and reports singular rows`.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Prepare once and apply at most one right-hand side. The rejection path skips applying it. No geometry or mass is computed.
- Shape construction: The result is a coefficient triple and does not emit faces.
- Spatial queries: All three equation rows are explicit. There is no search.
- Coupling: Cofactor dot products share the determinant. Repeated right-hand sides belong to prepareSolve3.
- Numerical decisions: Check the scaled determinant against the column-length rounding threshold. Exact rank alone does not predict the numerical rejection policy.
- Approximation: Use independently solved coordinates and the residual in the input rows. A small determinant alone cannot bound forward error.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

No solver is retained by this one-shot call. Vary one column and the right-hand side separately and compare restored solutions with the fixed-column reader.

- satisfied: false

# src/geometry/solid/AutoMovieGeometrySolidVector.ts#AutoMovieGeometrySolidVector.solve2

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[AutoMovieGeometrySolidVector.solve2](../../../src/geometry/solid/AutoMovieGeometrySolidVector.ts), through [solve2.ts](../../../src/internal/vectors/tuple3/solve2.ts), solves two coupled scalar equations for a local chart or correction, including nonsymmetric matrices.

[AutoMovieGeometrySolidVector.test.ts](../../../src/geometry/solid/AutoMovieGeometrySolidVector.test.ts) covers scaled and singular systems. Compare to elimination and substitute both returned values in the original rows. Earlier CI results do not establish current behavior.

Related assertions appear in `src/geometry/solid/AutoMovieGeometrySolidVector.test.ts#solves non-symmetric and pivoted systems and reports singular rows`.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: One determinant and two numerators suffice. A zero row or unresolved determinant avoids both result quotients. No mesh or mass is needed.
- Shape construction: Two unknowns describe a local system without geometry generation.
- Spatial queries: Coefficient entries are supplied directly. There are no spatial candidates.
- Coupling: Cramer numerators share the determinant. Scaled rows and columns avoid forming extreme unscaled products. A disappearing column triggers column-first equilibration.
- Numerical decisions: Compare the determinant magnitude to roundingBound on the sum of absolute diagonal products. Check exact dependence and a near-cancellation separately.
- Approximation: Inspect residuals after undoing both scales and compare with independent rational solutions. No iterative stopping or interpolated inverse is used.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

All scale factors are local. Changing a row must change the right-hand-side scaling too. Undo the row change and compare both coefficients and null decisions.

- satisfied: false
