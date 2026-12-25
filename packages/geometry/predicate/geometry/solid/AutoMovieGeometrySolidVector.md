# src/geometry/solid/AutoMovieGeometrySolidVector.ts#AutoMovieGeometrySolidVector.add

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`add`, `add`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `add` (src/geometry/solid/AutoMovieGeometrySolidVector.ts:38) is decided by its arguments, the record it is called on and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`add`, `add`) was read in full. Method: componentwise vector algebra by definition. It holds no constant beyond 0 to 3 of that definition, and no tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

src/geometry/solid/AutoMovieGeometrySolidVector.test.ts, 'keeps the algebraic identities of sums, products and length over 200 pairs', varies 200 pairs of unrelated sizes, signs and axes through the public namespace; the result always exists.

- satisfied: true

# src/geometry/solid/AutoMovieGeometrySolidVector.ts#AutoMovieGeometrySolidVector.combine

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`combine`, `combine`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `combine` (src/geometry/solid/AutoMovieGeometrySolidVector.ts:79) is decided by its arguments, the record it is called on and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`combine`, `combine`) was read in full. Method: componentwise vector algebra by definition. It holds no constant beyond 0 to 3 of that definition, and no tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

src/geometry/solid/AutoMovieGeometrySolidVector.test.ts, 'computes tuple algebra and honors signed cross product order' and 'solves non-symmetric and pivoted systems and reports singular rows', call `combine` across scales `1e-3`, `1`, `1e3`, mixed signs, all 3 axes, and the empty-list `[0, 0, 0]` case through the public namespace.

- satisfied: true

# src/geometry/solid/AutoMovieGeometrySolidVector.ts#AutoMovieGeometrySolidVector.cross

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`cross`, `cross`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `cross` (src/geometry/solid/AutoMovieGeometrySolidVector.ts:106) is decided by its arguments, the record it is called on and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`cross`, `cross`) was read in full. Method: componentwise vector algebra by definition. It holds no constant beyond 0 to 3 of that definition, and no tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

src/geometry/solid/AutoMovieGeometrySolidVector.test.ts, 'keeps the algebraic identities of sums, products and length over 200 pairs', varies 200 pairs of unrelated sizes, signs and axes through the public namespace; the result always exists.

- satisfied: true

# src/geometry/solid/AutoMovieGeometrySolidVector.ts#AutoMovieGeometrySolidVector.distance

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`distance`, `tuple3/distance`, `tuple3/norm`, `hypotBinary64`, `powerOfTwo`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `distance` (src/geometry/solid/AutoMovieGeometrySolidVector.ts:149) is decided by its arguments, the record it is called on and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`distance`, `tuple3/distance`, `tuple3/norm`, `hypotBinary64`, `powerOfTwo`) was read in full. Method: Euclidean norm of component differences via overflow- and underflow-safe binary64 `hypotBinary64` (`src/internal/binary64/binary64Operations/hypotBinary64.ts`, citing LAPACK and fdlibm). Constants `2^-450`, `2^500`, `2^600`, `2^-600` in `hypotBinary64.ts` and IEEE 754 binary64 exponent bias `1023` / bit shift `20` / byte offset `4` / `8`-byte view in `powerOfTwo.ts` derive strictly from IEEE 754 binary64 exponent range; special cases (`0`, `Infinity`, `NaN`) are stated on `hypotBinary64`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

src/geometry/solid/AutoMovieGeometrySolidVector.test.ts, 'computes tuple algebra and honors signed cross product order' and 'solves non-symmetric and pivoted systems and reports singular rows', call `distance` across scales `1e-3`, `1`, `1e3` and coordinate offsets through the public namespace; the distance always exists.

- satisfied: true

# src/geometry/solid/AutoMovieGeometrySolidVector.ts#AutoMovieGeometrySolidVector.dot

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`dot`, `dot`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `dot` (src/geometry/solid/AutoMovieGeometrySolidVector.ts:92) is decided by its arguments, the record it is called on and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`dot`, `dot`) was read in full. Method: componentwise vector algebra by definition. It holds no constant beyond 0 to 3 of that definition, and no tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

src/geometry/solid/AutoMovieGeometrySolidVector.test.ts, 'keeps the algebraic identities of sums, products and length over 200 pairs', varies 200 pairs of unrelated sizes, signs and axes through the public namespace; the result always exists.

- satisfied: true

# src/geometry/solid/AutoMovieGeometrySolidVector.ts#AutoMovieGeometrySolidVector.norm

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`norm`, `tuple3/norm`, `hypotBinary64`, `powerOfTwo`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `norm` (src/geometry/solid/AutoMovieGeometrySolidVector.ts:162) is decided by its arguments, the record it is called on and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`norm`, `tuple3/norm`, `hypotBinary64`, `powerOfTwo`) was read in full. Method: Euclidean norm via overflow- and underflow-safe binary64 `hypotBinary64` (`src/internal/binary64/binary64Operations/hypotBinary64.ts`, citing LAPACK and fdlibm). Constants `2^-450`, `2^500`, `2^600`, `2^-600` in `hypotBinary64.ts` and IEEE 754 binary64 exponent bias `1023` / bit shift `20` / byte offset `4` / `8`-byte view in `powerOfTwo.ts` derive strictly from IEEE 754 binary64 exponent range; special cases (`0`, `Infinity`, `NaN`) are stated on `hypotBinary64`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

src/geometry/solid/AutoMovieGeometrySolidVector.test.ts, 'keeps the algebraic identities of sums, products and length over 200 pairs', varies 200 pairs of unrelated sizes, signs and axes through the public namespace; the result always exists.

- satisfied: true

# src/geometry/solid/AutoMovieGeometrySolidVector.ts#AutoMovieGeometrySolidVector.rotate

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Unproven. The call closure of `rotate` holds 41 declarations (462 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/geometry/solid/AutoMovieGeometrySolidVector.ts:122 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `rotate` holds 41 declarations (462 lines) and was not read in full. 6 of 41 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `0x3fe921fb` (src/internal/binary64/binary64Operations/reduceAngle.ts:36), `0x413921fb` (src/internal/binary64/binary64Operations/reduceAngle.ts:42), `0.5` (src/internal/binary64/binary64Operations/reduceAngle.ts:43), `20` (src/internal/binary64/binary64Operations/reduceAngle.ts:48) (120 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

src/geometry/solid/AutoMovieGeometrySolidVector.test.ts, 'rotates by Rodrigues\' formula, exactly at no turn and not at all along the axis' and 'solves non-symmetric and pivoted systems and reports singular rows', call `rotate` across scales `1e-3`, `1`, `1e3`, zero and nonzero angles, and all three coordinate axes through the public namespace; the rotated vector always exists.

- satisfied: true

# src/geometry/solid/AutoMovieGeometrySolidVector.ts#AutoMovieGeometrySolidVector.scale

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`scale`, `scale`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `scale` (src/geometry/solid/AutoMovieGeometrySolidVector.ts:66) is decided by its arguments, the record it is called on and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`scale`, `scale`) was read in full. Method: componentwise vector algebra by definition. It holds no constant beyond 0 to 3 of that definition, and no tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

src/geometry/solid/AutoMovieGeometrySolidVector.test.ts, 'keeps the algebraic identities of sums, products and length over 200 pairs', varies 200 pairs of unrelated sizes, signs and axes through the public namespace; the result always exists.

- satisfied: true

# src/geometry/solid/AutoMovieGeometrySolidVector.ts#AutoMovieGeometrySolidVector.solve2

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`solve2`, `tuple3/solve2`, `NESTED_COORDINATE_OPERATIONS`, `roundingBound`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `solve2` (src/geometry/solid/AutoMovieGeometrySolidVector.ts:212) is decided by its arguments, the record it is called on and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`solve2`, `tuple3/solve2`, `NESTED_COORDINATE_OPERATIONS`, `roundingBound`) was read in full. Method: 2x2 Cramer's rule with Higham's binary64 rounding bound (`roundingBound.ts`, citing Higham *Accuracy and Stability of Numerical Algorithms*). The operation count `NESTED_COORDINATE_OPERATIONS = 64` bounds prior coordinate rounding, and determinants at or below `roundingBound(2 * entry + 3, size)` return `null` as stated.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

src/geometry/solid/AutoMovieGeometrySolidVector.test.ts, 'solves non-symmetric and pivoted systems and reports singular rows', calls `solve2` across scales `1e-3`, `1`, `1e3` through the public namespace and verifies `null` on singular proportional rows.

- satisfied: true

# src/geometry/solid/AutoMovieGeometrySolidVector.ts#AutoMovieGeometrySolidVector.solve3

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`solve3`, `tuple3/solve3`, `NESTED_COORDINATE_OPERATIONS`, `roundingBound`, `tuple3/norm`, `hypotBinary64`, `powerOfTwo`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `solve3` (src/geometry/solid/AutoMovieGeometrySolidVector.ts:191) is decided by its arguments, the record it is called on and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`solve3`, `tuple3/solve3`, `NESTED_COORDINATE_OPERATIONS`, `roundingBound`, `tuple3/norm`, `hypotBinary64`, `powerOfTwo`) was read in full. Method: 3x3 Cramer's rule with Higham's binary64 rounding bound (`roundingBound.ts`, citing Higham *Accuracy and Stability of Numerical Algorithms*) and LAPACK/fdlibm scaled norm (`hypotBinary64.ts`). The guard `(1e-280, 1e280)` avoids overflow/underflow in `prodSq` before falling back to `norm(c0) * norm(c1) * norm(c2)`, `7` counts the 3x3 determinant operations atop `3 * NESTED_COORDINATE_OPERATIONS` (`64`), and singular determinants at or below the bound return `null` as stated.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

src/geometry/solid/AutoMovieGeometrySolidVector.test.ts, 'solves non-symmetric and pivoted systems and reports singular rows', calls `solve3` across scales `1e-3`, `1`, `1e3` through the public namespace and verifies `null` on rank-deficient columns.

- satisfied: true

# src/geometry/solid/AutoMovieGeometrySolidVector.ts#AutoMovieGeometrySolidVector.sub

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`sub`, `sub`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `sub` (src/geometry/solid/AutoMovieGeometrySolidVector.ts:52) is decided by its arguments, the record it is called on and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`sub`, `sub`) was read in full. Method: componentwise vector algebra by definition. It holds no constant beyond 0 to 3 of that definition, and no tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

src/geometry/solid/AutoMovieGeometrySolidVector.test.ts, 'keeps the algebraic identities of sums, products and length over 200 pairs', varies 200 pairs of unrelated sizes, signs and axes through the public namespace; the result always exists.

- satisfied: true

# src/geometry/solid/AutoMovieGeometrySolidVector.ts#AutoMovieGeometrySolidVector.sum

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`sum`, `sum`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `sum` (src/geometry/solid/AutoMovieGeometrySolidVector.ts:136) is decided by its arguments, the record it is called on and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`sum`, `sum`) was read in full. Method: componentwise vector algebra by definition. It holds no constant beyond 0 to 3 of that definition, and no tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

src/geometry/solid/AutoMovieGeometrySolidVector.test.ts, 'computes tuple algebra and honors signed cross product order' and 'solves non-symmetric and pivoted systems and reports singular rows', call `sum` across scales `1e-3`, `1`, `1e3`, mixed signs, all 3 axes, and the zero-argument `[0, 0, 0]` case through the public namespace.

- satisfied: true

# src/geometry/solid/AutoMovieGeometrySolidVector.ts#AutoMovieGeometrySolidVector.unit

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`unit`, `tuple3/unit`, `tuple3/norm`, `hypotBinary64`, `powerOfTwo`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `unit` (src/geometry/solid/AutoMovieGeometrySolidVector.ts:174) is decided by its arguments, the record it is called on and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`unit`, `tuple3/unit`, `tuple3/norm`, `hypotBinary64`, `powerOfTwo`) was read in full. Method: division by the Euclidean norm via LAPACK/fdlibm scaled `hypotBinary64` (`src/internal/binary64/binary64Operations/hypotBinary64.ts`), returning `null` for the zero vector as stated. Constants in `hypotBinary64.ts` and `powerOfTwo.ts` derive strictly from IEEE 754 binary64 exponent bounds.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

src/geometry/solid/AutoMovieGeometrySolidVector.test.ts, 'computes tuple algebra and honors signed cross product order' and 'solves non-symmetric and pivoted systems and reports singular rows', call `unit` across scales `1e-3`, `1`, `1e3` and mixed signs through the public namespace and verify `null` for the zero vector.

- satisfied: true
