# src/geometry/loft/AutoMovieGeometryLoftFrame.ts#AutoMovieGeometryLoftFrame.horizontal

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`horizontal`, `horizontal`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `horizontal` (src/geometry/loft/AutoMovieGeometryLoftFrame.ts:50) is decided by its arguments, the record it is called on and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`horizontal`, `horizontal`) was read in full. Method: affine placement, projection and cross product on the supplied basis, which is taken as orthonormal. It holds no constant beyond 0 to 3 of that definition, and no tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/geometry/loft/AutoMovieGeometryLoftFrame.test.ts across scales `1e-3`, `1` and `1e3`, confirming origin `(0, y, 0)`, unit basis `u = +X`, `v = +Z`, and normal `+Y`.

- satisfied: true

# src/geometry/loft/AutoMovieGeometryLoftFrame.ts#AutoMovieGeometryLoftFrame.interpolate

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`interpolate`, `cubicHermiteBasis`, `sameDirection`, `matrix`, `transpose`, `multiply`, `apply`, `logarithm`, `exponential`, `inverseJacobian`, `rotationJacobianInverseCoefficient`, `rotationVectorLog`, `readBasisQuaternion`, `vectorOfTurn`, `sinBinary64`, `cosBinary64`, `tanBinary64`, `atan2Binary64`, `hypotBinary64`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `interpolate` (src/geometry/loft/AutoMovieGeometryLoftFrame.ts:101) is decided solely by the endpoint frames, tangents, optional angular velocities, parameter `t` and stated mathematical constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`interpolate`, `cubicHermiteBasis`, `sameDirection`, `matrix`, `transpose`, `multiply`, `apply`, `logarithm`, `exponential`, `inverseJacobian`, `rotationJacobianInverseCoefficient`, `rotationVectorLog`, `readBasisQuaternion`, `vectorOfTurn`, `sinBinary64`, `cosBinary64`, `tanBinary64`, `atan2Binary64`, `hypotBinary64`) was read in full. Method: cubic Hermite interpolation of origin (`cubicHermiteBasis`) paired with cubic Hermite interpolation on SO(3) (`R(t) = Ra exp([h(t)]x)` via Shepperd's quaternion logarithm, Rodrigues exponential with `1e-6` Taylor cutoff, and inverse right Jacobian series up to `pi` terminating at ULP convergence, reducing to slerp when `wa`/`wb` are omitted; `1e-12` identity-frame fast path keeps identical stationary frames exact). No refusal is used.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/geometry/loft/AutoMovieGeometryLoftFrame.test.ts across identical horizontal frames, oblique rotated frames, slerp vs constant-velocity Hermite parity, non-constant Hermite angular velocities, endpoint exactness (`t = 0, 1`) and basis orthonormality.

- satisfied: true

# src/geometry/loft/AutoMovieGeometryLoftFrame.ts#AutoMovieGeometryLoftFrame.local

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`local`, `local`, `dot`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `local` (src/geometry/loft/AutoMovieGeometryLoftFrame.ts:82) is decided by its arguments, the record it is called on and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`local`, `local`, `dot`) was read in full. Method: affine placement, projection and cross product on the supplied basis, which is taken as orthonormal. It holds no constant beyond 0 to 3 of that definition, and no tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/geometry/loft/AutoMovieGeometryLoftFrame.test.ts across horizontal, 90°-pitched and oblique orthonormal frames at scales `1e-3`, `1` and `1e3`, confirming off-plane normal offsets project away cleanly to recover `(x, z)`.

- satisfied: true

# src/geometry/loft/AutoMovieGeometryLoftFrame.ts#AutoMovieGeometryLoftFrame.normal

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`normal`, `normal`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `normal` (src/geometry/loft/AutoMovieGeometryLoftFrame.ts:60) is decided by its arguments, the record it is called on and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`normal`, `normal`) was read in full. Method: affine placement, projection and cross product on the supplied basis, which is taken as orthonormal. It holds no constant beyond 0 to 3 of that definition, and no tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/geometry/loft/AutoMovieGeometryLoftFrame.test.ts across horizontal, pitched and oblique frames at scales `1e-3`, `1` and `1e3`, verifying unit length and orthogonality to `u` and `v`.

- satisfied: true

# src/geometry/loft/AutoMovieGeometryLoftFrame.ts#AutoMovieGeometryLoftFrame.place

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`place`, `place`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `place` (src/geometry/loft/AutoMovieGeometryLoftFrame.ts:67) is decided by its arguments, the record it is called on and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`place`, `place`) was read in full. Method: affine placement, projection and cross product on the supplied basis, which is taken as orthonormal. It holds no constant beyond 0 to 3 of that definition, and no tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/geometry/loft/AutoMovieGeometryLoftFrame.test.ts across horizontal, pitched and oblique frames at scales `1e-3`, `1` and `1e3`, checking round-trip agreement with `local`.

- satisfied: true

# src/geometry/loft/AutoMovieGeometryLoftFrame.ts#AutoMovieGeometryLoftFrame.rate

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`rate`, `matrix`, `transpose`, `multiply`, `logarithm`, `apply`, `rotationVectorLog`, `readBasisQuaternion`, `vectorOfTurn`, `atan2Binary64`, `hypotBinary64`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `rate` (src/geometry/loft/AutoMovieGeometryLoftFrame.ts:121) is decided solely by the two frames, station span and stated mathematical constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`rate`, `matrix`, `transpose`, `multiply`, `logarithm`, `apply`, `rotationVectorLog`, `readBasisQuaternion`, `vectorOfTurn`, `atan2Binary64`, `hypotBinary64`) was read in full. Method: SO(3) logarithm `Ra log(Ra^T Rb) / span` via Shepperd's basis-to-quaternion conversion (`readBasisQuaternion`) and `2 atan2(|q_v|, w)` (`vectorOfTurn`, Sun `fdlibm` `atan2Binary64`, scaled `hypotBinary64`). No tolerance or unbounded iteration is used.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/geometry/loft/AutoMovieGeometryLoftFrame.test.ts across four turn axes (`+X`, `+Y`, `+Z`, oblique `(2, -3, 6)`), non-unit span `4`, zero-turn identical frames, and consistency with `interpolate` slerp.

- satisfied: true
