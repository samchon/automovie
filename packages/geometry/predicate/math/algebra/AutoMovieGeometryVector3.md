# src/math/algebra/AutoMovieGeometryVector3.ts#AutoMovieGeometryVector3.add

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`add`, `add`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `add` (src/math/algebra/AutoMovieGeometryVector3.ts:199) is decided by its arguments, the record it is called on and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`add`, `add`) was read in full. Method: componentwise Cartesian vector algebra by definition. It holds no constant beyond 0 to 3 of that definition, and no tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

src/math/algebra/AutoMovieGeometryVector3.test.ts, 'honors vector algebra, spherical bearings, angles, and tuple normalization across scales, axes, and degenerate inputs', exercises `add` across scales `1e-3`, `1`, `1e3`, mixed signs and all 3 axes through the public namespace; the sum always exists.

- satisfied: true

# src/math/algebra/AutoMovieGeometryVector3.ts#AutoMovieGeometryVector3.addScaled

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`addScaled`, `addScaled`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `addScaled` (src/math/algebra/AutoMovieGeometryVector3.ts:236) is decided by its arguments, the record it is called on and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`addScaled`, `addScaled`) was read in full. Method: componentwise Cartesian vector algebra by definition. It holds no constant beyond 0 to 3 of that definition, and no tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

src/math/algebra/AutoMovieGeometryVector3.test.ts, 'honors vector algebra, spherical bearings, angles, and tuple normalization across scales, axes, and degenerate inputs', verifies `addScaled` matches `add(a, scale(b, s))` across scales `1e-3`, `1`, `1e3` and negative multipliers through the public namespace; the result always exists.

- satisfied: true

# src/math/algebra/AutoMovieGeometryVector3.ts#AutoMovieGeometryVector3.angleBetween

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Unproven. The call closure of `angleBetween` holds 31 declarations (274 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/math/algebra/AutoMovieGeometryVector3.ts:305 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `angleBetween` holds 31 declarations (274 lines) and was not read in full. 4 of 31 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `4` (src/internal/binary64/binary64Operations/atan2Binary64.ts:46), `20` (src/internal/binary64/binary64Operations/atan2Binary64.ts:50), `60` (src/internal/binary64/binary64Operations/atan2Binary64.ts:52), `0.5` (src/internal/binary64/binary64Operations/atan2Binary64.ts:52) (36 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

src/math/algebra/AutoMovieGeometryVector3.test.ts, 'honors vector algebra, spherical bearings, angles, and tuple normalization across scales, axes, and degenerate inputs', verifies `angleBetween` on parallel (`0`), orthogonal (`pi/2`), antiparallel (`pi`), scaled vectors, and the zero-vector `0` contract through the public namespace.

- satisfied: true

# src/math/algebra/AutoMovieGeometryVector3.ts#AutoMovieGeometryVector3.boxCorners

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`boxCorners`, `boxCorners`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `boxCorners` (src/math/algebra/AutoMovieGeometryVector3.ts:186) is decided by its arguments, the record it is called on and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`boxCorners`, `boxCorners`) was read in full. Method: componentwise Cartesian vector algebra by definition. It holds no constant beyond 0 to 3 of that definition, and no tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

src/math/algebra/AutoMovieGeometryVector3.test.ts, 'projects onto the horizontal plane and traverses box corners with z fastest' and 'honors vector algebra, spherical bearings, angles, and tuple normalization across scales, axes, and degenerate inputs', verify all 8 corners and ordering across scales `1e-3`, `1`, `1e3` through the public namespace; the list always exists.

- satisfied: true

# src/math/algebra/AutoMovieGeometryVector3.ts#AutoMovieGeometryVector3.component

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`component`, `component`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `component` (src/math/algebra/AutoMovieGeometryVector3.ts:85) is decided by its arguments, the record it is called on and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`component`, `component`) was read in full. Method: componentwise Cartesian vector algebra by definition. It holds no constant beyond 0 to 3 of that definition, and no tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

src/math/algebra/AutoMovieGeometryVector3.test.ts, 'honors vector algebra, spherical bearings, angles, and tuple normalization across scales, axes, and degenerate inputs', verifies `component` for axes `0`, `1`, `2`, and out-of-range fallback to `z` across scales `1e-3`, `1`, `1e3` through the public namespace.

- satisfied: true

# src/math/algebra/AutoMovieGeometryVector3.ts#AutoMovieGeometryVector3.copy

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`copy`, `copy`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `copy` (src/math/algebra/AutoMovieGeometryVector3.ts:64) is decided by its arguments, the record it is called on and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`copy`, `copy`) was read in full. Method: componentwise Cartesian vector algebra by definition. It holds no constant beyond 0 to 3 of that definition, and no tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

src/math/algebra/AutoMovieGeometryVector3.test.ts, 'preserves axis order and distinguishes adjacent component values' and 'honors vector algebra, spherical bearings, angles, and tuple normalization across scales, axes, and degenerate inputs', verify non-aliasing `copy` across scales `1e-3`, `1`, `1e3` through the public namespace.

- satisfied: true

# src/math/algebra/AutoMovieGeometryVector3.ts#AutoMovieGeometryVector3.create

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`create`, `create`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `create` (src/math/algebra/AutoMovieGeometryVector3.ts:49) is decided by its arguments, the record it is called on and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`create`, `create`) was read in full. Method: componentwise Cartesian vector algebra by definition. It holds no constant beyond 0 to 3 of that definition, and no tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

src/math/algebra/AutoMovieGeometryVector3.test.ts, 'honors vector algebra, spherical bearings, angles, and tuple normalization across scales, axes, and degenerate inputs', calls `create` with zero-default and scaled signed coordinates across scales `1e-3`, `1`, `1e3` through the public namespace; the record always exists.

- satisfied: true

# src/math/algebra/AutoMovieGeometryVector3.ts#AutoMovieGeometryVector3.cross

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`cross`, `cross`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `cross` (src/math/algebra/AutoMovieGeometryVector3.ts:260) is decided by its arguments, the record it is called on and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`cross`, `cross`) was read in full. Method: componentwise Cartesian vector algebra by definition. It holds no constant beyond 0 to 3 of that definition, and no tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

src/math/algebra/AutoMovieGeometryVector3.test.ts, 'honors vector algebra, spherical bearings, angles, and tuple normalization across scales, axes, and degenerate inputs', verifies right-handedness and orthogonality of `cross` across scales `1e-3`, `1`, `1e3` and mixed signs through the public namespace.

- satisfied: true

# src/math/algebra/AutoMovieGeometryVector3.ts#AutoMovieGeometryVector3.crossDifferenceInto

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`crossDifferenceInto`, `crossDifferenceInto`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `crossDifferenceInto` (src/math/algebra/AutoMovieGeometryVector3.ts:275) is decided by its arguments, the record it is called on and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`crossDifferenceInto`, `crossDifferenceInto`) was read in full. Method: componentwise Cartesian vector algebra by definition. It holds no constant beyond 0 to 3 of that definition, and no tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

src/math/algebra/AutoMovieGeometryVector3.test.ts, 'writes the oriented cross product even when the output aliases any input' and 'honors vector algebra, spherical bearings, angles, and tuple normalization across scales, axes, and degenerate inputs', verify all aliasing cases and scaled shifted triangles through the public namespace.

- satisfied: true

# src/math/algebra/AutoMovieGeometryVector3.ts#AutoMovieGeometryVector3.distance

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`distance`, `vector3/distance`, `hypotBinary64`, `powerOfTwo`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `distance` (src/math/algebra/AutoMovieGeometryVector3.ts:320) is decided by its arguments, the record it is called on and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`distance`, `vector3/distance`, `hypotBinary64`, `powerOfTwo`) was read in full. Method: Euclidean distance via overflow- and underflow-safe binary64 `hypotBinary64` (`src/internal/binary64/binary64Operations/hypotBinary64.ts`, citing LAPACK and fdlibm). Constants `2^-450`, `2^500`, `2^600`, `2^-600` in `hypotBinary64.ts` and IEEE 754 binary64 exponent bias `1023` / shift `20` / offset `4` / `8`-byte view in `powerOfTwo.ts` derive strictly from IEEE 754 binary64 exponent range.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

src/math/algebra/AutoMovieGeometryVector3.test.ts, 'keeps length and normalization stable across binary64 extremes', varies axes and magnitudes from the least to the greatest double through the public namespace; the result always exists.

- satisfied: true

# src/math/algebra/AutoMovieGeometryVector3.ts#AutoMovieGeometryVector3.dot

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`dot`, `dot`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `dot` (src/math/algebra/AutoMovieGeometryVector3.ts:250) is decided by its arguments, the record it is called on and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`dot`, `dot`) was read in full. Method: componentwise Cartesian vector algebra by definition. It holds no constant beyond 0 to 3 of that definition, and no tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

src/math/algebra/AutoMovieGeometryVector3.test.ts, 'honors vector algebra, spherical bearings, angles, and tuple normalization across scales, axes, and degenerate inputs', verifies symmetry and orthogonality of `dot` across scales `1e-3`, `1`, `1e3` and mixed signs through the public namespace.

- satisfied: true

# src/math/algebra/AutoMovieGeometryVector3.ts#AutoMovieGeometryVector3.elevation

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Unproven. The call closure of `elevation` holds 28 declarations (235 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/math/algebra/AutoMovieGeometryVector3.ts:161 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `elevation` holds 28 declarations (235 lines) and was not read in full. 4 of 28 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `180` (src/internal/vectors/vector3/elevation.ts:19), `4` (src/internal/binary64/binary64Operations/atan2Binary64.ts:46), `20` (src/internal/binary64/binary64Operations/atan2Binary64.ts:50), `60` (src/internal/binary64/binary64Operations/atan2Binary64.ts:52) (37 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

src/math/algebra/AutoMovieGeometryVector3.test.ts, 'honors vector algebra, spherical bearings, angles, and tuple normalization across scales, axes, and degenerate inputs', exercises `elevation` on level (`0`), `±90`, `45` degree directions and the zero-vector `0` contract through the public namespace.

- satisfied: true

# src/math/algebra/AutoMovieGeometryVector3.ts#AutoMovieGeometryVector3.equals

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`equals`, `equals`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `equals` (src/math/algebra/AutoMovieGeometryVector3.ts:97) is decided by its arguments, the record it is called on and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`equals`, `equals`) was read in full. Method: componentwise Cartesian vector algebra by definition. It holds no constant beyond 0 to 3 of that definition, and no tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

src/math/algebra/AutoMovieGeometryVector3.test.ts, 'preserves axis order and distinguishes adjacent component values' and 'honors vector algebra, spherical bearings, angles, and tuple normalization across scales, axes, and degenerate inputs', verify exact component equality and 1-ulp discrimination across scales through the public namespace.

- satisfied: true

# src/math/algebra/AutoMovieGeometryVector3.ts#AutoMovieGeometryVector3.fromHeading

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Unproven. The call closure of `fromHeading` holds 39 declarations (436 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/math/algebra/AutoMovieGeometryVector3.ts:174 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `fromHeading` holds 39 declarations (436 lines) and was not read in full. 7 of 39 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `180` (src/internal/vectors/vector3/fromHeading.ts:18), `0x3fe921fb` (src/internal/binary64/binary64Operations/reduceAngle.ts:36), `0x413921fb` (src/internal/binary64/binary64Operations/reduceAngle.ts:42), `0.5` (src/internal/binary64/binary64Operations/reduceAngle.ts:43) (121 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

src/math/algebra/AutoMovieGeometryVector3.test.ts, 'honors vector algebra, spherical bearings, angles, and tuple normalization across scales, axes, and degenerate inputs', verifies `fromHeading` produces level unit directions across quadrants `[-135, -90, 0, 45, 90, 180]` that round-trip with `heading` through the public namespace.

- satisfied: true

# src/math/algebra/AutoMovieGeometryVector3.ts#AutoMovieGeometryVector3.heading

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Unproven. The call closure of `heading` holds 21 declarations (179 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/math/algebra/AutoMovieGeometryVector3.ts:148 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `heading` holds 21 declarations (179 lines) and was not read in full. 3 of 21 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `180` (src/internal/vectors/vector3/heading.ts:18), `4` (src/internal/binary64/binary64Operations/atan2Binary64.ts:46), `20` (src/internal/binary64/binary64Operations/atan2Binary64.ts:50), `60` (src/internal/binary64/binary64Operations/atan2Binary64.ts:52) (33 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

src/math/algebra/AutoMovieGeometryVector3.test.ts, 'honors vector algebra, spherical bearings, angles, and tuple normalization across scales, axes, and degenerate inputs', verifies `heading` across all quadrants, scale invariance (`* 50`), and the vertical/zero `0` contract through the public namespace.

- satisfied: true

# src/math/algebra/AutoMovieGeometryVector3.ts#AutoMovieGeometryVector3.horizontal

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`horizontal`, `horizontal`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `horizontal` (src/math/algebra/AutoMovieGeometryVector3.ts:119) is decided by its arguments, the record it is called on and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`horizontal`, `horizontal`) was read in full. Method: componentwise Cartesian vector algebra by definition. It holds no constant beyond 0 to 3 of that definition, and no tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

src/math/algebra/AutoMovieGeometryVector3.test.ts, 'projects onto the horizontal plane and traverses box corners with z fastest' and 'honors vector algebra, spherical bearings, angles, and tuple normalization across scales, axes, and degenerate inputs', verify `horizontal` projection across scales `1e-3`, `1`, `1e3` through the public namespace.

- satisfied: true

# src/math/algebra/AutoMovieGeometryVector3.ts#AutoMovieGeometryVector3.horizontalDistance

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`horizontalDistance`, `vector3/horizontalDistance`, `hypotBinary64`, `powerOfTwo`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `horizontalDistance` (src/math/algebra/AutoMovieGeometryVector3.ts:131) is decided by its arguments, the record it is called on and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`horizontalDistance`, `vector3/horizontalDistance`, `hypotBinary64`, `powerOfTwo`) was read in full. Method: XZ Euclidean distance via overflow- and underflow-safe binary64 `hypotBinary64` (`src/internal/binary64/binary64Operations/hypotBinary64.ts`, citing LAPACK and fdlibm). Constants in `hypotBinary64.ts` and `powerOfTwo.ts` derive strictly from IEEE 754 binary64 exponent bounds.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

src/math/algebra/AutoMovieGeometryVector3.test.ts, 'honors vector algebra, spherical bearings, angles, and tuple normalization across scales, axes, and degenerate inputs', verifies `horizontalDistance(a, b) = length(subtract(horizontal(a), horizontal(b)))` across scales `1e-3`, `1`, `1e3` through the public namespace.

- satisfied: true

# src/math/algebra/AutoMovieGeometryVector3.ts#AutoMovieGeometryVector3.length

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`length`, `vector3/length`, `hypotBinary64`, `powerOfTwo`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `length` (src/math/algebra/AutoMovieGeometryVector3.ts:291) is decided by its arguments, the record it is called on and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`length`, `vector3/length`, `hypotBinary64`, `powerOfTwo`) was read in full. Method: Euclidean norm via overflow- and underflow-safe binary64 `hypotBinary64` (`src/internal/binary64/binary64Operations/hypotBinary64.ts`, citing LAPACK and fdlibm). Constants in `hypotBinary64.ts` and `powerOfTwo.ts` derive strictly from IEEE 754 binary64 exponent bounds.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

src/math/algebra/AutoMovieGeometryVector3.test.ts, 'keeps length and normalization stable across binary64 extremes', varies axes and magnitudes from the least to the greatest double through the public namespace; an overflowing length is Infinity, as asserted.

- satisfied: true

# src/math/algebra/AutoMovieGeometryVector3.ts#AutoMovieGeometryVector3.mean

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`mean`, `mean`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `mean` (src/math/algebra/AutoMovieGeometryVector3.ts:107) is decided by its arguments, the record it is called on and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`mean`, `mean`) was read in full. Method: the arithmetic mean; an empty list, outside the premise of at least one point, returns NaN components. It holds no constant beyond 0 to 3 of that definition, and no tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

src/math/algebra/AutoMovieGeometryVector3.test.ts, 'honors vector algebra, spherical bearings, angles, and tuple normalization across scales, axes, and degenerate inputs', checks `mean` across scales `1e-3`, `1`, `1e3` and confirms the empty-list `NaN` contract through the public namespace.

- satisfied: true

# src/math/algebra/AutoMovieGeometryVector3.ts#AutoMovieGeometryVector3.normalize

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Unproven. The call closure of `normalize` holds 53 declarations (496 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/math/algebra/AutoMovieGeometryVector3.ts:333 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `normalize` holds 53 declarations (496 lines) and was not read in full. 3 of 53 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `511` (src/internal/vectors/vector3/extremeScale.ts:4), `450` (src/internal/binary64/binary64Operations/hypotBinary64.ts:4), `500` (src/internal/binary64/binary64Operations/hypotBinary64.ts:5), `600` (src/internal/binary64/binary64Operations/hypotBinary64.ts:6) (63 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

src/math/algebra/AutoMovieGeometryVector3.test.ts, 'keeps length and normalization stable across binary64 extremes', varies axes and magnitudes from the least to the greatest double through the public namespace; the zero vector returns itself, as asserted.

- satisfied: true

# src/math/algebra/AutoMovieGeometryVector3.ts#AutoMovieGeometryVector3.normalizeTuple

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Unproven. The call closure of `normalizeTuple` holds 54 declarations (508 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/math/algebra/AutoMovieGeometryVector3.ts:343 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `normalizeTuple` holds 54 declarations (508 lines) and was not read in full. 3 of 54 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `511` (src/internal/vectors/vector3/extremeScale.ts:4), `450` (src/internal/binary64/binary64Operations/hypotBinary64.ts:4), `500` (src/internal/binary64/binary64Operations/hypotBinary64.ts:5), `600` (src/internal/binary64/binary64Operations/hypotBinary64.ts:6) (63 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

src/math/algebra/AutoMovieGeometryVector3.test.ts, 'honors vector algebra, spherical bearings, angles, and tuple normalization across scales, axes, and degenerate inputs', verifies `normalizeTuple` across scales `1e-3`, `1`, `1e3`, `Number.MIN_VALUE`, and the zero-tuple `[0, 0, 0]` contract through the public namespace.

- satisfied: true

# src/math/algebra/AutoMovieGeometryVector3.ts#AutoMovieGeometryVector3.prepareLerp

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`prepareLerp`, `prepareLerp`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `prepareLerp` (src/math/algebra/AutoMovieGeometryVector3.ts:359) is decided by its arguments, the record it is called on and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`prepareLerp`, `prepareLerp`) was read in full. Method: componentwise Cartesian vector algebra by definition. It holds no constant beyond 0 to 3 of that definition, and no tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

src/math/algebra/AutoMovieGeometryVector3.test.ts, 'interpolates and extrapolates from a snapshot on repeated and out-of-order reads' and 'honors vector algebra, spherical bearings, angles, and tuple normalization across scales, axes, and degenerate inputs', verify snapshot isolation, extrapolation, and midpoint agreement with `mean` across scales `1e-3`, `1`, `1e3` through the public namespace.

- satisfied: true

# src/math/algebra/AutoMovieGeometryVector3.ts#AutoMovieGeometryVector3.scale

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`scale`, `scale`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `scale` (src/math/algebra/AutoMovieGeometryVector3.ts:225) is decided by its arguments, the record it is called on and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`scale`, `scale`) was read in full. Method: componentwise Cartesian vector algebra by definition. It holds no constant beyond 0 to 3 of that definition, and no tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

src/math/algebra/AutoMovieGeometryVector3.test.ts, 'honors vector algebra, spherical bearings, angles, and tuple normalization across scales, axes, and degenerate inputs', verifies `scale` across scales `1e-3`, `1`, `1e3` and negative multipliers through the public namespace; the scaled vector always exists.

- satisfied: true

# src/math/algebra/AutoMovieGeometryVector3.ts#AutoMovieGeometryVector3.subtract

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`subtract`, `subtract`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `subtract` (src/math/algebra/AutoMovieGeometryVector3.ts:212) is decided by its arguments, the record it is called on and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`subtract`, `subtract`) was read in full. Method: componentwise Cartesian vector algebra by definition. It holds no constant beyond 0 to 3 of that definition, and no tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

src/math/algebra/AutoMovieGeometryVector3.test.ts, 'honors vector algebra, spherical bearings, angles, and tuple normalization across scales, axes, and degenerate inputs', verifies `subtract(add(a, b), b) = a` across scales `1e-3`, `1`, `1e3` and mixed signs through the public namespace.

- satisfied: true

# src/math/algebra/AutoMovieGeometryVector3.ts#AutoMovieGeometryVector3.toTuple

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`toTuple`, `toTuple`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `toTuple` (src/math/algebra/AutoMovieGeometryVector3.ts:74) is decided by its arguments, the record it is called on and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`toTuple`, `toTuple`) was read in full. Method: componentwise Cartesian vector algebra by definition. It holds no constant beyond 0 to 3 of that definition, and no tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

src/math/algebra/AutoMovieGeometryVector3.test.ts, 'honors vector algebra, spherical bearings, angles, and tuple normalization across scales, axes, and degenerate inputs', verifies `toTuple` across scales `1e-3`, `1`, `1e3` and mixed signs through the public namespace; the tuple always exists.

- satisfied: true
