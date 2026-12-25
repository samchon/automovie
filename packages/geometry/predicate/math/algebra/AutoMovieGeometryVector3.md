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

The call closure (`angleBetween`, `cross`, `dot`, `length`, `atan2Binary64`, `atanBinary64`, `highWord`, `hypotBinary64`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`angleBetween`, `atan2Binary64`, `length`, `cross`, `dot`) was read in full. Method: Kahan's stable angle formula `atan2(|a x b|, a . b)` (`@reference` Godot `Vector3::angle_to`; V8/fdlibm `atan2Binary64`). No tolerance or iteration limit.

- satisfied: true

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

The call closure (`elevation`, `atan2Binary64`, `atanBinary64`, `hypotBinary64`, `highWord`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`elevation`, `atan2Binary64`, `hypotBinary64`) was read in full. Method: elevation `atan2(y, hypot(x, z)) * 180 / pi` (`@reference` three.js `Spherical.setFromCartesianCoords`; V8/fdlibm `atan2Binary64`). Constant `180` converts radians to degrees. No tolerance or iteration limit.

- satisfied: true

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

The call closure (`fromHeading`, `sinBinary64`, `cosBinary64`, `reduceAngle`, `reduceGreatAngle`, `sineNearZero`, `cosineNearZero`, `highWord`, `powerOfTwo`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`fromHeading`, `sinBinary64`, `cosBinary64`) was read in full. Method: cylindrical heading unit vector `(sin(h), 0, cos(h))` (`@reference` three.js `Vector3.setFromCylindricalCoords`; V8/fdlibm `sinBinary64`/`cosBinary64`). Constant `180` converts degrees to radians. No tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

src/math/algebra/AutoMovieGeometryVector3.test.ts, 'honors vector algebra, spherical bearings, angles, and tuple normalization across scales, axes, and degenerate inputs', verifies `fromHeading` produces level unit directions across quadrants `[-135, -90, 0, 45, 90, 180]` that round-trip with `heading` through the public namespace.

- satisfied: true

# src/math/algebra/AutoMovieGeometryVector3.ts#AutoMovieGeometryVector3.heading

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`heading`, `atan2Binary64`, `atanBinary64`, `highWord`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`heading`, `atan2Binary64`) was read in full. Method: azimuth `atan2(x, z) * 180 / pi` (`@reference` three.js `Spherical.setFromCartesianCoords`; V8/fdlibm `atan2Binary64`). Constant `180` converts radians to degrees. No tolerance or iteration limit.

- satisfied: true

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

The call closure (`normalize`, `normalizationScale`, `extremeScale`, `length`, `scale`, `create`, `powBinary64`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`normalize`, `normalizationScale`, `extremeScale`, `powBinary64`) was read in full. Method: unit scaling with max-component prescaling outside `[2^-511, 2^511]` (`extremeScale`, exact power-of-two bounds via `powBinary64`) so subnormal and extreme vectors keep direction without underflow/overflow; zero vector returns `(0, 0, 0)`. No tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

src/math/algebra/AutoMovieGeometryVector3.test.ts, 'keeps length and normalization stable across binary64 extremes', varies axes and magnitudes from the least to the greatest double through the public namespace; the zero vector returns itself, as asserted.

- satisfied: true

# src/math/algebra/AutoMovieGeometryVector3.ts#AutoMovieGeometryVector3.normalizeTuple

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`normalizeTuple`, `normalize`, `normalizationScale`, `extremeScale`, `length`, `scale`, `create`, `powBinary64`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`normalizeTuple`, `normalize`, `extremeScale`, `powBinary64`) was read in full. Method: delegates directly to `normalize` with `[2^-511, 2^511]` prescaling and copies the result into a fresh 3-tuple. No tolerance or iteration limit.

- satisfied: true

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
