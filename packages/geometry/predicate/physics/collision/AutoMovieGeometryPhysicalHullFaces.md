# src/physics/collision/AutoMovieGeometryPhysicalHullFaces.ts#AutoMovieGeometryPhysicalHullFaces.build

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`build`, `buildPhysicalHullFaces`, `buildPhysicalHullMesh`, `joinPhysicalHullTriangles`, `physicalHullPlanes`, `readSupportingPhysicalHullPlane`, `readEarliestPhysicalHullPlane`, `preparePhysicalHullLoop`, `prepareSortedPlanarHull`, `summarizePhysicalHullFaces`, `installPhysicalHullTables`, `physicalHullFlat`, `physicalHullEdges`, `weldDistance`, `hypotBinary64`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `build` (src/physics/collision/AutoMovieGeometryPhysicalHullFaces.ts:29) is decided solely by the 3D point set, `includeTables` flag and stated geometric constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`build`, `buildPhysicalHullFaces`, `buildPhysicalHullMesh`, `joinPhysicalHullTriangles`, `physicalHullPlanes`, `readSupportingPhysicalHullPlane`, `readEarliestPhysicalHullPlane`, `preparePhysicalHullLoop`, `prepareSortedPlanarHull`, `summarizePhysicalHullFaces`, `installPhysicalHullTables`, `physicalHullFlat`, `physicalHullEdges`, `weldDistance`, `hypotBinary64`) was read in full. Method: Quickhull 3D triangulation (Barber, Dobkin & Huhdanpaa 1996) followed by Jolt/Qhull coplanar face merging (`strictBehind = -4 * tolerance`, `tolerance = weldDistance(reach)` from Manifold `1e-12`), earliest-triple canonical supporting planes (bounded to 8 re-read passes), Andrew's monotone chain planar face loops, lazy flat plane/edge tables (`stride = 11`, safe-square coordinate guard `1e150 < sqrt(MAX_VALUE / 3)`), and empty-face result when points span no volume.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/physics/collision/AutoMovieGeometryPhysicalHullFaces.test.ts and src/physics/collision/AutoMovieGeometryPhysicalHull.test.ts across cubes with interior buried points and tetrahedra at scales `1e-3..1e3`, `includeTables: true/false`, and no-volume degenerate sets (empty, 3-point, collinear, coplanar) yielding zero faces.

- satisfied: true

# src/physics/collision/AutoMovieGeometryPhysicalHullFaces.ts#AutoMovieGeometryPhysicalHullFaces.copyHull

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`copyHull`, `copyPhysicalHullFaces`, `installPhysicalHullTables`, `physicalHullFlat`, `physicalHullEdges`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `copyHull` (src/physics/collision/AutoMovieGeometryPhysicalHullFaces.ts:43) is decided solely by the source hull record and stated layout constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`copyHull`, `copyPhysicalHullFaces`, `installPhysicalHullTables`, `physicalHullFlat`, `physicalHullEdges`) was read in full. Method: identity-preserving deep clone of hull vertices, faces and summary fields with fresh lazy `flat` (`stride = 11`), `edges` (`0x1000000` pair key) and packed coordinate (`1e150` overflow guard) properties. No tolerance or unbounded iteration is used.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/physics/collision/AutoMovieGeometryPhysicalHullFaces.test.ts checking face/vertex/buried equality and mutation isolation from the source hull.

- satisfied: true

# src/physics/collision/AutoMovieGeometryPhysicalHullFaces.ts#AutoMovieGeometryPhysicalHullFaces.mirrorHull

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`mirrorHull`, `mirrorPhysicalHullFaces`, `preparePhysicalHullLoop`, `prepareSortedPlanarHull`, `summarizePhysicalHullFaces`, `installPhysicalHullTables`, `physicalHullFlat`, `physicalHullEdges`, `dot`, `hypotBinary64`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `mirrorHull` (src/physics/collision/AutoMovieGeometryPhysicalHullFaces.ts:99) is decided solely by the reflected point set, source hull and stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`mirrorHull`, `mirrorPhysicalHullFaces`, `preparePhysicalHullLoop`, `prepareSortedPlanarHull`, `summarizePhysicalHullFaces`, `installPhysicalHullTables`, `physicalHullFlat`, `physicalHullEdges`, `dot`, `hypotBinary64`) was read in full. Method: reflection `diag(-1, 1, 1)` of face normals preserving face order and tolerance, re-extracting counter-clockwise face loops on reflected points by Andrew's monotone chain (`preparePhysicalHullLoop`) and summarizing vertices, radii, depth, buried depth and lazy tables (`installPhysicalHullTables`, `1e150` safe-square guard). No unbounded iteration is used.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/physics/collision/AutoMovieGeometryPhysicalHullFaces.test.ts checking exact reflected normals, preserved offsets, centre, radius, depth, buried depth, and face count parity against `build(mirrorX(pts))`.

- satisfied: true

# src/physics/collision/AutoMovieGeometryPhysicalHullFaces.ts#AutoMovieGeometryPhysicalHullFaces.mirrorX

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`mirrorX`, `mirrorPhysicalHullPoints`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `mirrorX` (src/physics/collision/AutoMovieGeometryPhysicalHullFaces.ts:55) is decided by its arguments, the record it is called on and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`mirrorX`, `mirrorPhysicalHullPoints`) was read in full. Method: reflection in X or translation of each point. It holds no constant beyond 0 to 3 of that definition, and no tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/physics/collision/AutoMovieGeometryPhysicalHullFaces.test.ts checking `(-x, y, z)` coordinates and non-mutation of the source point array.

- satisfied: true

# src/physics/collision/AutoMovieGeometryPhysicalHullFaces.ts#AutoMovieGeometryPhysicalHullFaces.shift

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`shift`, `shiftPhysicalHullPoints`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `shift` (src/physics/collision/AutoMovieGeometryPhysicalHullFaces.ts:68) is decided by its arguments, the record it is called on and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`shift`, `shiftPhysicalHullPoints`) was read in full. Method: reflection in X or translation of each point. It holds no constant beyond 0 to 3 of that definition, and no tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/physics/collision/AutoMovieGeometryPhysicalHullFaces.test.ts checking componentwise `point - by` translation and non-mutation of the source point array.

- satisfied: true

# src/physics/collision/AutoMovieGeometryPhysicalHullFaces.ts#AutoMovieGeometryPhysicalHullFaces.shiftHull

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`shiftHull`, `shiftPhysicalHullFaces`, `physicalHullFlat`, `physicalHullEdges`, `physicalHullFlatEdgeStride`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `shiftHull` (src/physics/collision/AutoMovieGeometryPhysicalHullFaces.ts:82) is decided solely by the source hull, translation vector and stated table layout constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`shiftHull`, `shiftPhysicalHullFaces`, `physicalHullFlat`, `physicalHullEdges`, `physicalHullFlatEdgeStride`) was read in full. Method: O(V + F) affine translation of hull vertices by `-by` and plane offsets by `-dot(n, by)`, shifting flat plane/edge tables (`stride = 11`, edge offset fields `0..2`, normal `7..9`, dot `10`) and packed coordinates (`1e150` safe-square guard) while preserving normals, radii, depth, buried depth and tolerance. No unbounded iteration is used.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/physics/collision/AutoMovieGeometryPhysicalHullFaces.test.ts checking translated centre, preserved radius/depth/buried/edge count, and parity against `build(shift(pts, by))`.

- satisfied: true
