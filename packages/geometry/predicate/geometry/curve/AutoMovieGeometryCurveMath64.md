# src/geometry/curve/AutoMovieGeometryCurveMath64.ts#AutoMovieGeometryCurveMath64.add

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`add`, `add`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `add` (src/geometry/curve/AutoMovieGeometryCurveMath64.ts:27) is decided by its arguments, the record it is called on and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`add`, `add`) was read in full. Method: componentwise vector arithmetic and the derivative of a cubic in Bezier form. It holds no constant beyond 0 to 3 of that definition, and no tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/geometry/curve/AutoMovieGeometryCurveMath64.test.ts across unrelated 3D tuples and scales (`1e-3`, `1`, `1e3`); total over 3-component tuples.

- satisfied: true

# src/geometry/curve/AutoMovieGeometryCurveMath64.ts#AutoMovieGeometryCurveMath64.angular

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`angular`, `slopes`, `AutoMovieGeometryPchip64.slopes`, `resolvePchipStationSlopes`, `readPchipWidths`, `readPchipSecants`, `resolvePchipSlopes`, `resolvePchipEndSlope`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `angular` (src/geometry/curve/AutoMovieGeometryCurveMath64.ts:200) is decided solely by the periodic support points and angular widths.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`angular`, `slopes`, `AutoMovieGeometryPchip64.slopes`, `resolvePchipStationSlopes`, `readPchipWidths`, `readPchipSecants`, `resolvePchipSlopes`, `resolvePchipEndSlope`) was read in full. Method: periodic one-wrapped-neighbour Fritsch-Butland PCHIP slopes (`src/internal/curve-interpolation/resolvePchipSlopes.ts`, citing Fritsch & Butland 1984) scaled by `1/3` for cubic Bezier handle offsets. It holds no constant beyond 0 to 3 of that definition and no tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/geometry/curve/AutoMovieGeometryCurveMath64.test.ts on nonuniform 3D periodic loops verifying handle length and C1 derivative continuity across every periodic seam.

- satisfied: true

# src/geometry/curve/AutoMovieGeometryCurveMath64.ts#AutoMovieGeometryCurveMath64.clone

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`clone`, `clone`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `clone` (src/geometry/curve/AutoMovieGeometryCurveMath64.ts:19) is decided by its arguments, the record it is called on and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`clone`, `clone`) was read in full. Method: componentwise vector arithmetic and the derivative of a cubic in Bezier form. It holds no constant beyond 0 to 3 of that definition, and no tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/geometry/curve/AutoMovieGeometryCurveMath64.test.ts across unrelated 3D tuples and scales confirming detached fresh copies; total over 3-component tuples.

- satisfied: true

# src/geometry/curve/AutoMovieGeometryCurveMath64.ts#AutoMovieGeometryCurveMath64.cubic

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Unproven. The call closure of `cubic` holds 39 declarations (373 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/geometry/curve/AutoMovieGeometryCurveMath64.ts:105 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `cubic` holds 39 declarations (373 lines) and was not read in full. 2 of 39 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `4` (src/internal/binary64/binary64Operations/powBinary64.ts:72), `0x7fffffff` (src/internal/binary64/binary64Operations/powBinary64.ts:79), `0x7ff00000` (src/internal/binary64/binary64Operations/powBinary64.ts:87), `0x43400000` (src/internal/binary64/binary64Operations/powBinary64.ts:99) (58 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/geometry/curve/AutoMovieGeometryCurveMath64.test.ts across unrelated 3D cubics, scales (`1e-2` to `1e2`), endpoints and interior parameters matching subdivided de Casteljau children.

- satisfied: true

# src/geometry/curve/AutoMovieGeometryCurveMath64.ts#AutoMovieGeometryCurveMath64.derivative

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`derivative`, `derivative`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `derivative` (src/geometry/curve/AutoMovieGeometryCurveMath64.ts:119) is decided by its arguments, the record it is called on and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`derivative`, `derivative`) was read in full. Method: componentwise vector arithmetic and the derivative of a cubic in Bezier form. It holds no constant beyond 0 to 3 of that definition, and no tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/geometry/curve/AutoMovieGeometryCurveMath64.test.ts across unrelated 3D cubics, scales (`1e-2` to `1e2`), chart widths and periodic loop seams confirming exact endpoint derivatives and C1 continuity.

- satisfied: true

# src/geometry/curve/AutoMovieGeometryCurveMath64.ts#AutoMovieGeometryCurveMath64.fieldSlopes

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`fieldSlopes`, `AutoMovieGeometryPchip64.fieldSlopes`, `resolvePchipFieldSlopes`, `readPchipWidths`, `readPchipSecants`, `resolvePchipSlopes`, `resolvePchipEndSlope`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `fieldSlopes` (src/geometry/curve/AutoMovieGeometryCurveMath64.ts:188) is decided solely by the stations and node rows.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`fieldSlopes`, `AutoMovieGeometryPchip64.fieldSlopes`, `resolvePchipFieldSlopes`, `readPchipWidths`, `readPchipSecants`, `resolvePchipSlopes`, `resolvePchipEndSlope`) was read in full. Method: delegates directly to Fritsch-Butland 3D field slopes (`src/internal/curve-interpolation/resolvePchipSlopes.ts`, citing Fritsch & Butland 1984). It holds no constant beyond 0 to 3 of that definition and no tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/geometry/curve/AutoMovieGeometryCurveMath64.test.ts confirming exact agreement with `AutoMovieGeometryPchip64.fieldSlopes` on nonuniform 3D station rows.

- satisfied: true

# src/geometry/curve/AutoMovieGeometryCurveMath64.ts#AutoMovieGeometryCurveMath64.hermite

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`hermite`, `clone`, `add`, `sub`, `scale`, `AutoMovieGeometrySolidVector.{add,sub,scale}`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `hermite` (src/geometry/curve/AutoMovieGeometryCurveMath64.ts:73) is decided solely by the endpoint values, derivatives and chart width.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`hermite`, `clone`, `add`, `sub`, `scale`, `AutoMovieGeometrySolidVector.{add,sub,scale}`) was read in full. Method: exact algebraic conversion from cubic Hermite `(a, b, da, db)` on width `dy` to cubic Bernstein controls `[a, a + (dy/3) da, b - (dy/3) db, b]`. It holds no constant beyond 0 to 3 and no tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/geometry/curve/AutoMovieGeometryCurveMath64.test.ts across unrelated 3D endpoints, derivatives, scales (`1e-2` to `1e2`) and chart widths, verifying exact round-trip with `toHermite`, `cubic` and `derivative`.

- satisfied: true

# src/geometry/curve/AutoMovieGeometryCurveMath64.ts#AutoMovieGeometryCurveMath64.mix

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`mix`, `add`, `sub`, `scale`, `AutoMovieGeometrySolidVector.{add,sub,scale}`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `mix` (src/geometry/curve/AutoMovieGeometryCurveMath64.ts:60) is decided solely by its two vector endpoints and scalar parameter.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`mix`, `add`, `sub`, `scale`, `AutoMovieGeometrySolidVector.{add,sub,scale}`) was read in full. Method: unclamped affine interpolation `a + (b - a) t` in binary64. It holds no constant beyond 0 to 3 and no tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/geometry/curve/AutoMovieGeometryCurveMath64.test.ts across scales (`1e-3`, `1`, `1e3`), interior `t = 0.5` and unclamped extrapolation `t = -0.5, 1.5`; total over 3-component tuples.

- satisfied: true

# src/geometry/curve/AutoMovieGeometryCurveMath64.ts#AutoMovieGeometryCurveMath64.partition

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`partition`, `clone`, `split`, `mix`, `add`, `sub`, `scale`, `AutoMovieGeometrySolidVector.{add,sub,scale}`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `partition` (src/geometry/curve/AutoMovieGeometryCurveMath64.ts:145) is decided solely by the cubic span, relative widths and affine flag.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`partition`, `clone`, `split`, `mix`, `add`, `sub`, `scale`, `AutoMovieGeometrySolidVector.{add,sub,scale}`) was read in full. Method: iterated de Casteljau subdivision by sequential remaining width fraction `w / remaining`, refusing nonpositive or non-finite widths. It holds no constant beyond 0 to 3 and no tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/geometry/curve/AutoMovieGeometryCurveMath64.test.ts across scales (`1e-2` to `1e2`), both affine and linear blend modes, unnormalized relative widths `[1, 2, 1]` matching exact cubic samples, and refusals on zero, negative, `NaN` and `Infinity` widths.

- satisfied: true

# src/geometry/curve/AutoMovieGeometryCurveMath64.ts#AutoMovieGeometryCurveMath64.scale

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`scale`, `scale`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `scale` (src/geometry/curve/AutoMovieGeometryCurveMath64.ts:49) is decided by its arguments, the record it is called on and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`scale`, `scale`) was read in full. Method: componentwise vector arithmetic and the derivative of a cubic in Bezier form. It holds no constant beyond 0 to 3 of that definition, and no tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/geometry/curve/AutoMovieGeometryCurveMath64.test.ts across unrelated 3D tuples, negative factors and scales (`1e-3`, `1`, `1e3`); total over 3-component tuples.

- satisfied: true

# src/geometry/curve/AutoMovieGeometryCurveMath64.ts#AutoMovieGeometryCurveMath64.slopes

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`slopes`, `AutoMovieGeometryPchip64.slopes`, `resolvePchipStationSlopes`, `readPchipWidths`, `readPchipSecants`, `resolvePchipSlopes`, `resolvePchipEndSlope`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `slopes` (src/geometry/curve/AutoMovieGeometryCurveMath64.ts:168) is decided solely by the stations and values.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`slopes`, `AutoMovieGeometryPchip64.slopes`, `resolvePchipStationSlopes`, `readPchipWidths`, `readPchipSecants`, `resolvePchipSlopes`, `resolvePchipEndSlope`) was read in full. Method: delegates directly to Fritsch-Butland scalar PCHIP slopes (`src/internal/curve-interpolation/resolvePchipSlopes.ts`, citing Fritsch & Butland 1984). It holds no constant beyond 0 to 3 of that definition and no tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/geometry/curve/AutoMovieGeometryCurveMath64.test.ts confirming exact agreement with `AutoMovieGeometryPchip64.slopes` on nonuniform stations.

- satisfied: true

# src/geometry/curve/AutoMovieGeometryCurveMath64.ts#AutoMovieGeometryCurveMath64.spans

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`spans`, `clone`, `add`, `sub`, `scale`, `AutoMovieGeometrySolidVector.{add,sub,scale}`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `spans` (src/geometry/curve/AutoMovieGeometryCurveMath64.ts:212) is decided solely by the periodic supports, scaled handles and span widths.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`spans`, `clone`, `add`, `sub`, `scale`, `AutoMovieGeometrySolidVector.{add,sub,scale}`) was read in full. Method: closed-loop cubic Bernstein assembly `[p_i, p_i + w_i h_i, p_{i+1} - w_i h_{i+1}, p_{i+1}]` wrapping index `n = (i + 1) % length`. It holds no constant beyond 0 to 3 and no tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/geometry/curve/AutoMovieGeometryCurveMath64.test.ts on nonuniform 3D periodic loops verifying C0 endpoint equality and C1 derivative continuity across every seam.

- satisfied: true

# src/geometry/curve/AutoMovieGeometryCurveMath64.ts#AutoMovieGeometryCurveMath64.split

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`split`, `clone`, `mix`, `add`, `sub`, `scale`, `AutoMovieGeometrySolidVector.{add,sub,scale}`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `split` (src/geometry/curve/AutoMovieGeometryCurveMath64.ts:132) is decided solely by the cubic controls, split parameter and affine flag.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`split`, `clone`, `mix`, `add`, `sub`, `scale`, `AutoMovieGeometrySolidVector.{add,sub,scale}`) was read in full. Method: three-stage de Casteljau subdivision at `t` with selectable affine (`a + (b - a) t`) or linear (`(1 - t) a + t b`) blend order. It holds no constant beyond 0 to 3 and no tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/geometry/curve/AutoMovieGeometryCurveMath64.test.ts across scales (`1e-2` to `1e2`) and both `affine` modes verifying shared split vertex and exact agreement with the original cubic on both halves.

- satisfied: true

# src/geometry/curve/AutoMovieGeometryCurveMath64.ts#AutoMovieGeometryCurveMath64.sub

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`sub`, `sub`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `sub` (src/geometry/curve/AutoMovieGeometryCurveMath64.ts:38) is decided by its arguments, the record it is called on and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`sub`, `sub`) was read in full. Method: componentwise vector arithmetic and the derivative of a cubic in Bezier form. It holds no constant beyond 0 to 3 of that definition, and no tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/geometry/curve/AutoMovieGeometryCurveMath64.test.ts across unrelated 3D tuples and scales (`1e-3`, `1`, `1e3`); total over 3-component tuples.

- satisfied: true

# src/geometry/curve/AutoMovieGeometryCurveMath64.ts#AutoMovieGeometryCurveMath64.toHermite

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`toHermite`, `clone`, `endpointDerivative`, `derivative`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `toHermite` (src/geometry/curve/AutoMovieGeometryCurveMath64.ts:94) is decided solely by the four cubic controls and positive finite chart width.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`toHermite`, `clone`, `endpointDerivative`, `derivative`) was read in full. Method: exact inverse cubic Bernstein-to-Hermite conversion (`P'(0) = 3(P_1 - P_0)/dy`, `P'(1) = 3(P_3 - P_2)/dy`) with overflow-avoiding quotient reorderings when an ordinary evaluation exceeds `Number.MAX_VALUE / 24` (where `24` bounds the sum of absolute derivative weights across all 4 cubic controls) or loses a nonzero difference to `0`/`Infinity`. Constants: `4` is the cubic control count; `24` is the worst-case ordinary derivative coefficient sum. Throws on nonpositive/non-finite width, non-cubic nets or unresolved binary64 derivatives.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/geometry/curve/AutoMovieGeometryCurveMath64.test.ts across unrelated 3D cubics, scales (`1e-2` to `1e2`) and chart widths, plus refusals for nonpositive/`NaN`/`Infinity` widths, non-cubic nets and non-finite controls.

- satisfied: true
