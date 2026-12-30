# src/geometry/solid/AutoMovieGeometrySolidQuaternion.ts#AutoMovieGeometrySolidQuaternion.fromAxisAngle

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[AutoMovieGeometrySolidQuaternion.fromAxisAngle](../../../src/geometry/solid/AutoMovieGeometrySolidQuaternion.ts), through [readAxisAngleScalars.ts](../../../src/internal/rotation/readAxisAngleScalars.ts), converts an axis and a right-handed turn in degrees to an XYZW tuple. The same scalar calculation serves the object quaternion API.

[AutoMovieGeometrySolidQuaternion.test.ts](../../../src/geometry/solid/AutoMovieGeometrySolidQuaternion.test.ts) covers zero and extreme axis scales. Compare full basis turns with a direct rotation matrix, independently of the shared object implementation. Only earlier CI results were cited.

The current changes remain unverified. Independent controls and affected consumer suites remain unverified for this page.

Related assertions appear in `src/geometry/solid/AutoMovieGeometrySolidQuaternion.test.ts#a turn about an axis is that of Rodrigues' formula, whatever the length of the axis` and `src/geometry/solid/AutoMovieGeometrySolidQuaternion.test.ts#handles zero axis, extreme axis scales, large vectors, inverse products and non-mutation`.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: A zero axis skips trigonometry. Otherwise compute one half-angle pair and emit one tuple without constructing a mesh or aggregating mass.
- Shape construction: No surface is transformed in this conversion.
- Spatial queries: There is no search for a candidate axis.
- Coupling: [quaternionNormalizationDivisor](../../../src/internal/rotation/quaternionNormalizationDivisor.ts) scales the three components together before the norm. The normalized vector part shares one sine factor. The tuple and record readers share [writeSineCosine](../../../src/internal/binary64/binary64Operations/writeSineCosine.ts). One argument reduction replaces two on each nonzero axis. The callback receives four scalars before an inner invocation can overwrite the workspace.
- Numerical decisions: Check identity on zero length and retention of direction for axes at 1e-300 and 1e200. No exact sign is requested.
- Approximation: Compare shortest orientation angle, including twist, and the displacement of a known off-axis point. Scaling the input axis must preserve orientation.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The module-level tuple constructor captures no input. Changing degrees and restoring them must produce independent quaternions with no persistent preparation.

- satisfied: false

# src/geometry/solid/AutoMovieGeometrySolidQuaternion.ts#AutoMovieGeometrySolidQuaternion.multiply

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[AutoMovieGeometrySolidQuaternion.multiply](../../../src/geometry/solid/AutoMovieGeometrySolidQuaternion.ts), through [readQuaternionProduct.ts](../../../src/internal/rotation/readQuaternionProduct.ts), composes two rotations in Hamilton order. The right operand acts first for both tuple and record callers.

[AutoMovieGeometrySolidQuaternion.test.ts](../../../src/geometry/solid/AutoMovieGeometrySolidQuaternion.test.ts) covers parity with object multiplication. Use noncommuting quarter turns on three basis vectors as an independent order control. Only earlier CI results were cited.

Related assertions appear in `src/geometry/solid/AutoMovieGeometrySolidQuaternion.test.ts#the right operand of a product acts first`.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Compute four output components directly instead of expanding two matrices. No geometry or mass enters.
- Shape construction: The product is a rotation record. There are no joined faces.
- Spatial queries: Both rotations are known without an orientation search.
- Coupling: Use the bilinear product without fitting or choosing a quaternion hemisphere.
- Numerical decisions: Check the identity and equivalent opposite quaternion signs. Preserve the scalar product order for binary64 parity.
- Approximation: Compare the product on a full basis with the two successive transformations, including accumulated angular error.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The static tuple writer creates a new result. Reverse and restore the operand order and compare with independently composed matrices.

- satisfied: false

# src/geometry/solid/AutoMovieGeometrySolidQuaternion.ts#AutoMovieGeometrySolidQuaternion.rotate

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[AutoMovieGeometrySolidQuaternion.rotate](../../../src/geometry/solid/AutoMovieGeometrySolidQuaternion.ts), through [readRotatedVectorScalars.ts](../../../src/internal/rotation/readRotatedVectorScalars.ts), rotates a vector by a supplied unit quaternion. Both direction and offset calls share the scalar kernel and recoverVectorRotation.

[AutoMovieGeometrySolidQuaternion.test.ts](../../../src/geometry/solid/AutoMovieGeometrySolidQuaternion.test.ts) covers agreement with Rodrigues and extreme input scales. Check each component and a small unchanged coordinate independently. Only earlier CI results were cited.

Related assertions appear in `src/geometry/solid/AutoMovieGeometrySolidQuaternion.test.ts#tuple operations match record rotations bitwise with one read per component` and `src/geometry/solid/AutoMovieGeometrySolidQuaternion.test.ts#handles zero axis, extreme axis scales, large vectors, inverse products and non-mutation`.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: One doubled cross and its correction replace two quaternion products. Recovery allocates records only when a component fails. No mesh or mass is drawn.
- Shape construction: A transformed vector is sufficient without transformed vertices or faces.
- Spatial queries: No spatial pruning is needed for one prescribed rotation.
- Coupling: Use the quaternion vector part and scalar together. Recover overflowing components with a rescaled vector and its lost remainder.
- Numerical decisions: Compare unchanged finite components and the recovered ones separately, including opposite quaternion representatives.
- Approximation: Bound displacement at the reference vector length. Matrix or Rodrigues comparison is independent of the record wrapper sharing this kernel.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

There is no stored rotation result. Vary the vector magnitude and quaternion sign, then restore the inputs to compare against a fresh evaluation.

- satisfied: false
