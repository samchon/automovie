# src/geometry/loft/AutoMovieGeometryLoftChain.ts#AutoMovieGeometryLoftChain.axis

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`axis`, `placement`, `admitLayerStation`, `readLoftChainFrame`, `readLoftChainCoefficients`, `readLoftChainLift`, `center`, `place`, `normal`) was read in full. Its transitive `AutoMovieGeometryConstructionRelativeTolerance = 5e-3` is a dimensionless fraction of the parameter's own extent/span, free of subject knowledge. Its names, constants, messages and branches carry no action, body, body part or kind of scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`axis`, `placement`, `admitLayerStation`, `readLoftChainFrame`, `readLoftChainCoefficients`, `readLoftChainLift`) was read in full. Method: delegates to `placement` (principal-domain admission with `1e-9` mm endpoint snap, cubic/quintic Hermite coefficient/lift evaluation, frame placement `1e-12` ortho tolerance) and returns its lifted centroid axis point, throwing on refusal.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/geometry/loft/AutoMovieGeometryLoftChain.test.ts across scales `0.1`, `1`, `10` plus out-of-domain throw.

- satisfied: true

# src/geometry/loft/AutoMovieGeometryLoftChain.ts#AutoMovieGeometryLoftChain.bracket

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`bracket`, `admitLayerStation`, `locateLayerBracket`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`bracket`, `admitLayerStation`, `locateLayerBracket`) was read in full. Method: admits `s` within the principal layer span (clamping `<= 1e-9` mm overshoots to the nearest end) and returns the containing layer index pair `[lo, hi]`, throwing outside the domain.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/geometry/loft/AutoMovieGeometryLoftChain.test.ts across scales `0.1`, `1`, `10` plus out-of-domain throw.

- satisfied: true

# src/geometry/loft/AutoMovieGeometryLoftChain.ts#AutoMovieGeometryLoftChain.center

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`center`, `center`, `width`, `harmonicWidth`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `center` (src/geometry/loft/AutoMovieGeometryLoftChain.ts:170) is decided by its arguments, the record it is called on and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`center`, `center`, `width`, `harmonicWidth`) was read in full. Method: a lookup of the chain's poles, end layers or control mean. It holds no constant beyond 0 to 3 of that definition, and no tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/geometry/loft/AutoMovieGeometryLoftChain.test.ts across scales `0.1`, `1`, `10`.

- satisfied: true

# src/geometry/loft/AutoMovieGeometryLoftChain.ts#AutoMovieGeometryLoftChain.closed

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`closed`, `closed`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `closed` (src/geometry/loft/AutoMovieGeometryLoftChain.ts:36) is decided by its arguments, the record it is called on and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`closed`, `closed`) was read in full. Method: a lookup of the chain's poles, end layers or control mean. It holds no constant beyond 0 to 3 of that definition, and no tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/geometry/loft/AutoMovieGeometryLoftChain.test.ts for both `"bottom"` and `"top"` ends.

- satisfied: true

# src/geometry/loft/AutoMovieGeometryLoftChain.ts#AutoMovieGeometryLoftChain.coefficients

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`coefficients`, `admitLayerStation`, `locateLayerBracket`, `readLoftChainCoefficients`, `cubicHermiteBasis`) was read in full. Its transitive `AutoMovieGeometryConstructionRelativeTolerance = 5e-3` is a dimensionless fraction of the parameter's own extent/span, free of subject knowledge. Its names, constants, messages and branches carry no action, body, body part or kind of scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`coefficients`, `admitLayerStation`, `readLoftChainCoefficients`, `cubicHermiteBasis`) was read in full. Method: cubic or quintic station-Hermite interpolation (`cubicHermiteBasis` coeffs `4`/`6`/`12`, `1e-9` mm endpoint admission) or declared root/angle `coefficientSource` interpolation; throws outside the principal domain.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/geometry/loft/AutoMovieGeometryLoftChain.test.ts across scales `0.1`, `1`, `10` plus out-of-domain throw.

- satisfied: true

# src/geometry/loft/AutoMovieGeometryLoftChain.ts#AutoMovieGeometryLoftChain.derivative

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`derivative`, `admitLayerStation`, `locateLayerBracket`, `readLoftChainDerivative`, `cubicHermiteBasis`) was read in full. Its transitive `AutoMovieGeometryConstructionRelativeTolerance = 5e-3` is a dimensionless fraction of the parameter's own extent/span, free of subject knowledge. Its names, constants, messages and branches carry no action, body, body part or kind of scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`derivative`, `admitLayerStation`, `readLoftChainDerivative`, `cubicHermiteBasis`) was read in full. Method: exact station derivative of the cubic/quintic Hermite coefficient rule (`cubicHermiteBasis` coeffs `4`/`6`/`12`, `1e-9` mm endpoint admission) or `coefficientSource` chain-rule derivative; throws outside the principal domain.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/geometry/loft/AutoMovieGeometryLoftChain.test.ts across scales `0.1`, `1`, `10`.

- satisfied: true

# src/geometry/loft/AutoMovieGeometryLoftChain.ts#AutoMovieGeometryLoftChain.frame

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`frame`, `readLoftChainFrame`, `admitLayerStation`, `engineLoftFrame/interpolate`, `prepareStationHermiteWeights`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`frame`, `readLoftChainFrame`, `engineLoftFrame/interpolate`, `prepareStationHermiteWeights`) was read in full. Method: reads the interval's analytic `frameSource` axis or interpolates layer frames with Hermite weights (`4`/`5` quintic terms, `1e-12` orthonormalization guard, `1e-9` mm endpoint admission), throwing on refusal.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/geometry/loft/AutoMovieGeometryLoftChain.test.ts across scales `0.1`, `1`, `10`.

- satisfied: true

# src/geometry/loft/AutoMovieGeometryLoftChain.ts#AutoMovieGeometryLoftChain.lift

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`lift`, `admitLayerStation`, `locateLayerBracket`, `readLoftChainLift`, `cubicHermiteBasis`) was read in full. Its transitive `AutoMovieGeometryConstructionRelativeTolerance = 5e-3` is a dimensionless fraction of the parameter's own extent/span, free of subject knowledge. Its names, constants, messages and branches carry no action, body, body part or kind of scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`lift`, `admitLayerStation`, `readLoftChainLift`) was read in full. Method: evaluates per-control out-of-plane lift by the same cubic/quintic station-Hermite rule (`cubicHermiteBasis` coeffs `4`/`6`/`12`, `1e-9` mm endpoint admission), returning `null` when no layer carries lift.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/geometry/loft/AutoMovieGeometryLoftChain.test.ts across scales `0.1`, `1`, `10` plus unlifted `null` case.

- satisfied: true

# src/geometry/loft/AutoMovieGeometryLoftChain.ts#AutoMovieGeometryLoftChain.local

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`local`, `readLoftChainFrame`, `frameLocal`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`local`, `readLoftChainFrame`, `frameLocal`) was read in full. Method: projects world points onto the station frame's `(u, v)` basis `(p - origin) . (u, v)`, throwing if the frame is refused.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/geometry/loft/AutoMovieGeometryLoftChain.test.ts across scales `0.1`, `1`, `10`.

- satisfied: true

# src/geometry/loft/AutoMovieGeometryLoftChain.ts#AutoMovieGeometryLoftChain.placement

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`placement`, `admitLayerStation`, `locateLayerBracket`, `readLoftChainFrame`, `readLoftChainCoefficients`, `readLoftChainLift`, `center`, `place`, `normal`) was read in full. Its transitive `AutoMovieGeometryConstructionRelativeTolerance = 5e-3` is a dimensionless fraction of the parameter's own extent/span, free of subject knowledge. Its names, constants, messages and branches carry no action, body, body part or kind of scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`placement`, `admitLayerStation`, `readLoftChainFrame`, `readLoftChainCoefficients`, `readLoftChainLift`) was read in full. Method: admits station within the principal domain (`1e-9` mm endpoint snap), evaluates frame, section centroid (`center`) and mean lift along frame normal (`normal`), returning `{ frame, axis }` or structured refusal outside the principal domain.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/geometry/loft/AutoMovieGeometryLoftChain.test.ts across scales `0.1`, `1`, `10` plus out-of-domain refusal.

- satisfied: true

# src/geometry/loft/AutoMovieGeometryLoftChain.ts#AutoMovieGeometryLoftChain.ring

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`ring`, `engineLoftPoint/sampler`, `engineLoftPoint/lazy`, `readLoftChainFrame`, `readLoftChainCoefficients`, `evaluatePeriodicBSpline`) was read in full. Its transitive `AutoMovieGeometryConstructionRelativeTolerance = 5e-3` is a dimensionless fraction of the parameter's own extent/span, free of subject knowledge. Its names, constants, messages and branches carry no action, body, body part or kind of scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`ring`, `engineLoftPoint/sampler`, `evaluatePeriodicBSpline`) was read in full. Method: builds one station point sampler (`sampler`, periodic cubic B-spline `1/6`/`4` weights or native source) and evaluates all requested phases into world coordinates, returning structured refusals for out-of-domain stations or unadmitted phases.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/geometry/loft/AutoMovieGeometryLoftChain.test.ts across scales `0.1`, `1`, `10` plus out-of-domain refusal.

- satisfied: true

# src/geometry/loft/AutoMovieGeometryLoftChain.ts#AutoMovieGeometryLoftChain.section

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`section`, `evaluatePeriodicBSpline`, `cosBinary64`, `sinBinary64`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`section`, `evaluatePeriodicBSpline`) was read in full. Method: evaluates `[x, z, dx/dt, dz/dt]` in the section plane from uniform periodic cubic B-spline (`1/6`, `4` weights) or truncated Fourier harmonics (`cosBinary64`/`sinBinary64`). No tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/geometry/loft/AutoMovieGeometryLoftChain.test.ts across scales `0.1`, `1`, `10`.

- satisfied: true

# src/geometry/loft/AutoMovieGeometryLoftChain.ts#AutoMovieGeometryLoftChain.station

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`station`, `station`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `station` (src/geometry/loft/AutoMovieGeometryLoftChain.ts:50) is decided by its arguments, the record it is called on and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`station`, `station`) was read in full. Method: a lookup of the chain's poles, end layers or control mean. It holds no constant beyond 0 to 3 of that definition, and no tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/geometry/loft/AutoMovieGeometryLoftChain.test.ts across scales `0.1`, `1`, `10`.

- satisfied: true
