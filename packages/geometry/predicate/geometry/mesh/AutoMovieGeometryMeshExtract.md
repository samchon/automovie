# src/geometry/mesh/AutoMovieGeometryMeshExtract.ts#AutoMovieGeometryMeshExtract.IUpright.cut

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

`cut` (src/geometry/mesh/AutoMovieGeometryMeshExtract.ts:80) declares a signature only. Its name and parameters carry no action, body, body part or kind of object, and it has no constant or branch.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven at the declaration. `cut` (src/geometry/mesh/AutoMovieGeometryMeshExtract.ts:80) is a type member that computes nothing; its implementers hold the method, constants and no-value results, and none is cited here. Repair: cite the implementers' statements, or take type declarations out of the claim.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Unproven at the declaration. `cut` (src/geometry/mesh/AutoMovieGeometryMeshExtract.ts:80) is a type member that computes nothing; its implementers hold the method, constants and no-value results, and none is cited here. No test is attributed to the signature. Repair: cite the implementers' tests, or take type declarations out of the claim.

- satisfied: false

# src/geometry/mesh/AutoMovieGeometryMeshExtract.ts#AutoMovieGeometryMeshExtract.hermite

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`hermite`, `cubicHermiteBasis`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `hermite` (src/geometry/mesh/AutoMovieGeometryMeshExtract.ts:626) is decided by its arguments, the record it is called on and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`hermite`, `cubicHermiteBasis`) was read in full. Method: the cubic Hermite basis, a definition. Its numerals above 3 are those of that definition: `6` (src/internal/interpolation/interpolation/cubicHermiteBasis.ts:19), `4` (src/internal/interpolation/interpolation/cubicHermiteBasis.ts:20), `12` (src/internal/interpolation/interpolation/cubicHermiteBasis.ts:24).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/geometry/mesh/AutoMovieGeometryMeshExtract.test.ts reproducing exact cubic polynomials across scales `0.01`, `1` and `100`.

- satisfied: true

# src/geometry/mesh/AutoMovieGeometryMeshExtract.ts#AutoMovieGeometryMeshExtract.outline

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`outline`, `prepareOutline`, `outlineWithHeights`, `chain`, `enclose`, `meshWeldDistance`, `measureTuplePlanarArea`, `placeRingInRing`, `hypotBinary64`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `outline` (src/geometry/mesh/AutoMovieGeometryMeshExtract.ts:168) is decided solely by the mesh, section frame, stations, axis and options.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`outline`, `prepareOutline`, `outlineWithHeights`, `chain`, `enclose`, `meshWeldDistance`, `measureTuplePlanarArea`, `placeRingInRing`, `hypotBinary64`) was read in full. Method: symbolic above-plane perturbation triangle-edge slicing, half-edge chaining with Manifold `meshWeldDistance` (`1e-12` relative) deduplication, greedy nearest-end open-chain bridging up to caller `bridge`, even-odd outer-loop enclosure filtering (`placeRingInRing`) and optional neighbour-jump flagging.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/geometry/mesh/AutoMovieGeometryMeshExtract.test.ts across closed cubes, open triangles, slit tubes with/without `bridge`, unshared seam vertices, empty planes and jump flagging.

- satisfied: true

# src/geometry/mesh/AutoMovieGeometryMeshExtract.ts#AutoMovieGeometryMeshExtract.prepareAlong

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`prepareAlong`, `upright`, `outlineWithHeights`, `chain`, `enclose`, `meshWeldDistance`, `measureTuplePlanarArea`, `placeRingInRing`, `hypotBinary64`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `prepareAlong` (src/geometry/mesh/AutoMovieGeometryMeshExtract.ts:124) is decided solely by the metre mesh, orthonormal axes and optional owner predicate.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`prepareAlong`, `upright`, `outlineWithHeights`, `chain`, `enclose`, `meshWeldDistance`, `measureTuplePlanarArea`, `placeRingInRing`, `hypotBinary64`) was read in full. Method: metre-to-millimetre conversion (`1000` mm/m), defensive copy with optional owner mask, and cached exact plane slicing (`outlineWithHeights`) returning structured clones.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/geometry/mesh/AutoMovieGeometryMeshExtract.test.ts slicing a 2 m x 1 m x 1 m box along `+X` (`floor = 0`, `crown = 2000`, mid-section area `1,000,000 mm^2`).

- satisfied: true

# src/geometry/mesh/AutoMovieGeometryMeshExtract.ts#AutoMovieGeometryMeshExtract.prepareOutline

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`prepareOutline`, `outlineWithHeights`, `chain`, `enclose`, `meshWeldDistance`, `measureTuplePlanarArea`, `placeRingInRing`, `hypotBinary64`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `prepareOutline` (src/geometry/mesh/AutoMovieGeometryMeshExtract.ts:190) is decided solely by the fixed mesh, frame, axis, stations and options.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`prepareOutline`, `outlineWithHeights`, `chain`, `enclose`, `meshWeldDistance`, `measureTuplePlanarArea`, `placeRingInRing`, `hypotBinary64`) was read in full. Method: precomputed vertex-height projection along `frame.axes[axis]` feeding exact plane slicing (`outlineWithHeights`, `meshWeldDistance`, `placeRingInRing`) per station query.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/geometry/mesh/AutoMovieGeometryMeshExtract.test.ts comparing batched jump-checked stations against isolated single-station cuts.

- satisfied: true

# src/geometry/mesh/AutoMovieGeometryMeshExtract.ts#AutoMovieGeometryMeshExtract.prepareUpright

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`prepareUpright`, `prepareAlong`, `upright`, `outlineWithHeights`, `chain`, `enclose`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `prepareUpright` (src/geometry/mesh/AutoMovieGeometryMeshExtract.ts:98) is decided solely by the Y-up metre mesh and optional owner predicate.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`prepareUpright`, `prepareAlong`, `upright`, `outlineWithHeights`, `chain`, `enclose`) was read in full. Method: delegates to `prepareAlong` with canonical world axes `[[1,0,0], [0,1,0], [0,0,1]]` and `1000` mm/m conversion.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/geometry/mesh/AutoMovieGeometryMeshExtract.test.ts across owner-filtered shells, post-prepare buffer mutation isolation, empty planes, bridged slits and unshared seam vertices.

- satisfied: true

# src/geometry/mesh/AutoMovieGeometryMeshExtract.ts#AutoMovieGeometryMeshExtract.profileCurve

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`profileCurve`, `clockLoop`, `readClock`, `AutoMovieGeometryNaturalSpline.{create,read}`, `cubicHermiteBasis`, `measureTuplePlanarArea`, `positiveModulo`, `locateSpan`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `profileCurve` (src/geometry/mesh/AutoMovieGeometryMeshExtract.ts:512) is decided solely by the station loops, station and clock.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`profileCurve`, `clockLoop`, `readClock`, `AutoMovieGeometryNaturalSpline.{create,read}`, `cubicHermiteBasis`, `measureTuplePlanarArea`, `positiveModulo`, `locateSpan`) was read in full. Method: CCW unit-clock periodic cubic Hermite loops (`clockLoop`, `readClock`, `cubicHermiteBasis`) blended across stations by cardinal natural cubic splines (`AutoMovieGeometryNaturalSpline`). Refuses `< 2` stations, `< 3` knots per loop, or non-strictly-increasing/`NaN` station orders.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/geometry/mesh/AutoMovieGeometryMeshExtract.test.ts checking `point`, `phase`, `jet` consistency on a two-station loop family plus refusals on single-station, duplicate-station and `NaN`-station inputs.

- satisfied: true

# src/geometry/mesh/AutoMovieGeometryMeshExtract.ts#AutoMovieGeometryMeshExtract.reduce

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`reduce`, `remove`, `refit`, `spanError`, `worstSpan`, `prominence`, `inflections`, `cubicHermiteBasis`, `roundingBound`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `reduce` (src/geometry/mesh/AutoMovieGeometryMeshExtract.ts:242) is decided solely by the dense `(station, value)` points, tolerance, pins and exclusions.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`reduce`, `remove`, `refit`, `spanError`, `worstSpan`, `prominence`, `inflections`, `cubicHermiteBasis`, `roundingBound`) was read in full. Method: Lyche & Morken (CAGD 4, 1987) greedy cubic Hermite knot removal with per-step least-squares neighbouring slope refitting (`roundingBound(4 * (samples + 14), saa * sbb)` singular-determinant guard), pinning endpoints, caller pins, prominent extrema (`> 2 * tolerance`) and prominent inflections. Refuses `< 2` kept points.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/geometry/mesh/AutoMovieGeometryMeshExtract.test.ts on linear runs (exact 2 knots, zero error) and tent profiles preserving the prominent apex.

- satisfied: true

# src/geometry/mesh/AutoMovieGeometryMeshExtract.ts#AutoMovieGeometryMeshExtract.reduceLoop

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`reduceLoop`, `remove`, `refit`, `spanError`, `worstSpan`, `inflections`, `cubicHermiteBasis`, `roundingBound`, `positiveModulo`, `hypotBinary64`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `reduceLoop` (src/geometry/mesh/AutoMovieGeometryMeshExtract.ts:360) is decided solely by the dense 2D closed loop, tolerance, pins and exclusions.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`reduceLoop`, `remove`, `refit`, `spanError`, `worstSpan`, `inflections`, `cubicHermiteBasis`, `roundingBound`, `positiveModulo`, `hypotBinary64`) was read in full. Method: chord-length parameterized periodic Lyche & Morken (1987) cubic Hermite knot removal retaining at least `4` knots, axis extrema with zero axis tangent, caller pins and prominent inflections (`> 2 * tolerance`). Refuses `< 4` kept points.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/geometry/mesh/AutoMovieGeometryMeshExtract.test.ts across scaled closed loops confirming `>= 4` knots, error within tolerance, and refusal on `< 4` points.

- satisfied: true
