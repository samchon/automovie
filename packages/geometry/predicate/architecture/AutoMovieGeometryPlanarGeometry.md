# src/architecture/AutoMovieGeometryPlanarGeometry.ts#AutoMovieGeometryPlanarGeometry.outlineCentroid

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`outlineCentroid`, `planarCentroid`, `flatDoubledArea`, `planarRounding`, `nestedCoordinateRounding`, `roundingBound`, `NESTED_COORDINATE_OPERATIONS`, `hypotBinary64`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result is decided solely by the polygon's 2D coordinates.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`outlineCentroid`, `planarCentroid`, `flatDoubledArea`, `planarRounding`, `hypotBinary64`) was read in full. Method: shoelace area-weighted centroid translated about the first corner, falling back to vertex mean when `|doubledArea| <= 2 * planarRounding * perimeter` (`NESTED_COORDINATE_OPERATIONS = 64`, Higham 2002 ch. 3; `hypotBinary64` scaling constants `450`, `500`, `600`) and returning `NaN` for an empty outline. No iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/architecture/AutoMovieGeometryPlanarGeometry.test.ts across CCW/CW windings, scales (`1e-2` to `1e2`), collinear fallback and empty outline (`NaN`).

- satisfied: true

# src/architecture/AutoMovieGeometryPlanarGeometry.ts#AutoMovieGeometryPlanarGeometry.outlineHull

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`outlineHull`, `measureDoubledPlanarArea`, `sumDoubledArea`, `sumCrossProducts`, `overflowsBinary64`, `hypotBinary64`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result is decided solely by the profile outline and per-edge bulges.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`outlineHull`, `measureDoubledPlanarArea`, `sumDoubledArea`, `sumCrossProducts`, `hypotBinary64`) was read in full. Method: conservative straight-edge ring bounding outward circular arcs by adding chord-perpendicular sagitta offsets `(chord / 2) * bulge` using `hypotBinary64` (`450`, `500`, `600`) and signed shoelace winding (`sumCrossProducts`). No tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/architecture/AutoMovieGeometryPlanarGeometry.test.ts across concave CCW/CW arced profiles, inward/outward bulges and zero-area two-arc circles.

- satisfied: true

# src/architecture/AutoMovieGeometryPlanarGeometry.ts#AutoMovieGeometryPlanarGeometry.placeInRing

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`placeInRing`, `planarCoordinate`, `pointOnSegment`, `planarSide`, `edgeCrossesRay`, `orientSolidChart`, `isNormalBinary64`, `orient2d`, `finiteBinary64Grid`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`placeInRing`, `pointOnSegment`, `edgeCrossesRay`, `orientSolidChart`) was read in full. Method: boundary segment membership followed by exact even-odd horizontal ray crossing using `orientSolidChart` (8-eps binary64 filter, Shewchuk exact `orient2d` within `[1e-135, 1e135]` and exact BigInt `finiteBinary64Grid` fallback); returns `-1` for an empty ring. No iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/architecture/AutoMovieGeometryPlanarGeometry.test.ts across concave arced hulls, circle hulls and empty rings (`-1`).

- satisfied: true

# src/architecture/AutoMovieGeometryPlanarGeometry.ts#AutoMovieGeometryPlanarGeometry.planarRounding

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`planarRounding`, `nestedCoordinateRounding`, `roundingBound`, `NESTED_COORDINATE_OPERATIONS`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`planarRounding`, `nestedCoordinateRounding`, `roundingBound`, `NESTED_COORDINATE_OPERATIONS`) was read in full. Method: Higham (2002, ch. 3) linear coordinate rounding bound `64 * (Number.EPSILON / 2) * reach` (`NESTED_COORDINATE_OPERATIONS = 64` for 8 nested transforms). Returns `0` for an empty list. No iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/architecture/AutoMovieGeometryPlanarGeometry.test.ts across scales (`1e-2` to `1e2`) and empty point arrays (`0`).

- satisfied: true

# src/architecture/AutoMovieGeometryPlanarGeometry.ts#AutoMovieGeometryPlanarGeometry.planarSide

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`planarSide`, `planarCoordinate`, `orientSolidChart`, `isNormalBinary64`, `orient2d`, `finiteBinary64Grid`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`planarSide`, `orientSolidChart`) was read in full. Method: exact 2D orientation via `orientSolidChart` (8-eps filter, Shewchuk exact `orient2d` on `[1e-135, 1e135]`, exact BigInt `finiteBinary64Grid` fallback), or rounding-slacked cross test `|cross| <= 2 * rounding * L1spans` when caller supplies `rounding > 0`. No iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/architecture/AutoMovieGeometryPlanarGeometry.test.ts across left, right and collinear points at scales `1e-2` to `1e2`.

- satisfied: true

# src/architecture/AutoMovieGeometryPlanarGeometry.ts#AutoMovieGeometryPlanarGeometry.pointOnSegment

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`pointOnSegment`, `planarCoordinate`, `planarSide`, `orientSolidChart`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`pointOnSegment`, `planarSide`, `orientSolidChart`) was read in full. Method: axis-aligned closed bounding-box test (`±2 * rounding`) combined with collinearity `planarSide(from, to, point, rounding) === 0`. No iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/architecture/AutoMovieGeometryPlanarGeometry.test.ts for interior and collinear exterior points across scales `1e-2` to `1e2`.

- satisfied: true

# src/architecture/AutoMovieGeometryPlanarGeometry.ts#AutoMovieGeometryPlanarGeometry.polygonBounds

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`polygonBounds`, `polygonBounds`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `polygonBounds` (src/architecture/AutoMovieGeometryPlanarGeometry.ts:136) is decided by its arguments, the record it is called on and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`polygonBounds`, `polygonBounds`) was read in full. Method: componentwise extrema, the definition of an axis-aligned bounding box. It holds no constant beyond 0 to 3 of that definition, and no tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/architecture/AutoMovieGeometryPlanarGeometry.test.ts across scaled polygons (`1e-2` to `1e2`) and empty rings (infinite extrema).

- satisfied: true

# src/architecture/AutoMovieGeometryPlanarGeometry.ts#AutoMovieGeometryPlanarGeometry.polygonInside

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`polygonInside`, `planarRounding`, `placeInRing`, `pointOnSegment`, `segmentsMeet`, `planarSide`, `edgeCrossesRay`, `orientSolidChart`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`polygonInside`, `planarRounding`, `placeInRing`, `pointOnSegment`, `segmentsMeet`) was read in full. Method: checks every inner corner lies inside/on `outer`, no edge pair strictly crosses, and every sub-segment midpoint split by outer vertices lying on the inner edge stays inside/on `outer`, all under `planarRounding` (`64 * eps/2 * reach`). No unbounded iteration.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/architecture/AutoMovieGeometryPlanarGeometry.test.ts across concave notch exits, reversed windings, flush contact, convex contact, crossings and empty rings.

- satisfied: true

# src/architecture/AutoMovieGeometryPlanarGeometry.ts#AutoMovieGeometryPlanarGeometry.polygonIsSimple

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`polygonIsSimple`, `planarRingCrossingFailure`, `findMeetingSides`, `neighbouringRingEdges`, `planarRounding`, `segmentsMeet`, `planarSide`, `pointOnSegment`, `orientSolidChart`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`polygonIsSimple`, `planarRingCrossingFailure`, `findMeetingSides`, `segmentsMeet`) was read in full. Method: x-sorted sweep-and-prune (`slack = 3 * planarRounding`) testing all non-adjacent edge pairs with `segmentsMeet` under `planarRounding` (`64 * eps/2 * reach`). No unbounded iteration.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/architecture/AutoMovieGeometryPlanarGeometry.test.ts across simple rectangles, conservative arced hulls and self-crossing bowties at scales `1e-2` to `1e2`.

- satisfied: true

# src/architecture/AutoMovieGeometryPlanarGeometry.ts#AutoMovieGeometryPlanarGeometry.polygonShortestEdge

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`polygonShortestEdge`, `hypotBinary64`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`polygonShortestEdge`, `hypotBinary64`) was read in full. Method: minimum cyclic edge Euclidean length via overflow-safe `hypotBinary64` (`450`, `500`, `600`), returning `Infinity` for an empty ring. No tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/architecture/AutoMovieGeometryPlanarGeometry.test.ts across scaled rectangles (`1e-2` to `1e2`) and empty rings (`Infinity`).

- satisfied: true

# src/architecture/AutoMovieGeometryPlanarGeometry.ts#AutoMovieGeometryPlanarGeometry.polygonsOverlap

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`polygonsOverlap`, `ringsMeet`, `placeInRing`, `planarRounding`, `segmentsMeet`, `planarSide`, `pointOnSegment`, `edgeCrossesRay`, `orientSolidChart`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`polygonsOverlap`, `ringsMeet`, `placeInRing`) was read in full. Method: boundary meeting (`ringsMeet` via `segmentsMeet` under `planarRounding`) or mutual point-in-ring containment (`placeInRing`). No unbounded iteration.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/architecture/AutoMovieGeometryPlanarGeometry.test.ts across separated, boundary-touching and identical rectangles at scales `1e-2` to `1e2`.

- satisfied: true

# src/architecture/AutoMovieGeometryPlanarGeometry.ts#AutoMovieGeometryPlanarGeometry.segmentsMeet

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`segmentsMeet`, `planarSide`, `pointOnSegment`, `orientSolidChart`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`segmentsMeet`, `planarSide`, `pointOnSegment`, `orientSolidChart`) was read in full. Method: exact/slacked straddling sign test (`planarSide`) for `"cross"`, endpoint membership (`pointOnSegment`) for `"touch"`, exact-crossing fallback so true crossings never classify as apart, else `null`. No iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/architecture/AutoMovieGeometryPlanarGeometry.test.ts across crossing, endpoint-touching and disjoint segment pairs at scales `1e-2` to `1e2`.

- satisfied: true
