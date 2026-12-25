# src/geometry/primitive/AutoMovieGeometryAxisDirection.ts#AutoMovieGeometryAxisDirection.project

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`project`, `projectAxisDirection`, `AutoMovieGeometrySolidVector.{sub,scale,dot}`, `hypotBinary64`, `MINIMUM_NORMAL_BINARY64`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `project` (src/geometry/primitive/AutoMovieGeometryAxisDirection.ts:25) is decided by its arguments and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`project`, `projectAxisDirection`, `AutoMovieGeometrySolidVector`, `hypotBinary64`, `MINIMUM_NORMAL_BINARY64`) was read in full. Method: Gram-Schmidt orthogonal projection `up - (up · tangent) * tangent` (Golub & Van Loan *Matrix Computations*) with pre-scaling by `max(|up_i|)` whenever `max(|up_i|) > Number.MAX_VALUE / 4` (factor `4` prevents overflow in the 3-term dot product and difference) or the raw projected norm falls below `MINIMUM_NORMAL_BINARY64 = 2.2250738585072014e-308` (IEEE-754 smallest positive normal binary64), preserving direction across subnormal and extreme scales. Zero input returns `normalNorm: 0`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

src/geometry/primitive/AutoMovieGeometryAxisDirection.test.ts, 'projects, normalizes and reflects directions across subnormal, ordinary and extreme scales', calls `project` through the public namespace across scales `1e-315` to `1e307`, all three coordinate axes, and zero input (`normalNorm: 0`).

- satisfied: true

# src/geometry/primitive/AutoMovieGeometryAxisDirection.ts#AutoMovieGeometryAxisDirection.reflect

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`reflect`, `reflectAxisDirection`, `unitAxisDirection`, `AutoMovieGeometrySolidVector.{sub,scale,dot}`, `hypotBinary64`, `MINIMUM_NORMAL_BINARY64`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `reflect` (src/geometry/primitive/AutoMovieGeometryAxisDirection.ts:48) is decided by its arguments and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`reflect`, `reflectAxisDirection`, `unitAxisDirection`, `hypotBinary64`, `MINIMUM_NORMAL_BINARY64`) was read in full. Method: Householder reflection `v - (2 / ||d||^2) (d · v) d` (Golub & Van Loan *Matrix Computations*), falling back to reflection through the scale-safe unit normal `unitAxisDirection` whenever `squaredNorm < MINIMUM_NORMAL_BINARY64` (`2^-1022`) or `max(|d_i|) > sqrt(Number.MAX_VALUE / 3)` (prevents overflow of the 3-term squared norm). A zero direction returns `vector` unchanged.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

src/geometry/primitive/AutoMovieGeometryAxisDirection.test.ts, 'projects, normalizes and reflects directions across subnormal, ordinary and extreme scales', calls `reflect` through the public namespace across scales `1e-315` to `1e307`, all three axes, verifying involution and zero-direction passthrough.

- satisfied: true

# src/geometry/primitive/AutoMovieGeometryAxisDirection.ts#AutoMovieGeometryAxisDirection.unit

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`unit`, `unitAxisDirection`, `AutoMovieGeometrySolidVector.scale`, `hypotBinary64`, `MINIMUM_NORMAL_BINARY64`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `unit` (src/geometry/primitive/AutoMovieGeometryAxisDirection.ts:37) is decided by its arguments and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`unit`, `unitAxisDirection`, `hypotBinary64`, `MINIMUM_NORMAL_BINARY64`) was read in full. Method: Euclidean normalization `v / ||v||`, pre-scaling by `max(|v_i|)` whenever `norm < MINIMUM_NORMAL_BINARY64` (`2^-1022`) or `max(|v_i|) > Number.MAX_VALUE / 2` so subnormal or huge vectors never round to zero or infinity. Nonpositive norm or zero vector returns `vector` unchanged for caller admission.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

src/geometry/primitive/AutoMovieGeometryAxisDirection.test.ts, 'projects, normalizes and reflects directions across subnormal, ordinary and extreme scales', calls `unit` through the public namespace across scales `1e-315` to `1e307`, all three axes, and verifies zero-vector passthrough.

- satisfied: true
