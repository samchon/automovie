# src/physics/collision/AutoMovieGeometryPhysicalShapeRay.ts#AutoMovieGeometryPhysicalShapeRay.ISurface.read

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

`read` (src/physics/collision/AutoMovieGeometryPhysicalShapeRay.ts:100) declares a signature only. Its name and parameters carry no action, body, body part or kind of object, and it has no constant or branch.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven at the declaration. `read` (src/physics/collision/AutoMovieGeometryPhysicalShapeRay.ts:100) is a type member that computes nothing; its implementers hold the method, constants and no-value results, and none is cited here. Repair: cite the implementers' statements, or take type declarations out of the claim.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Unproven at the declaration. `read` (src/physics/collision/AutoMovieGeometryPhysicalShapeRay.ts:100) is a type member that computes nothing; its implementers hold the method, constants and no-value results, and none is cited here. No test is attributed to the signature. Repair: cite the implementers' tests, or take type declarations out of the claim.

- satisfied: false

# src/physics/collision/AutoMovieGeometryPhysicalShapeRay.ts#AutoMovieGeometryPhysicalShapeRay.cast

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`cast`, `castPhysicalShapeRay`, `normalize`, `addScaled`, `add`, `subtract`, `hypotBinary64`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `cast` (src/physics/collision/AutoMovieGeometryPhysicalShapeRay.ts:169) is decided solely by the SDF callback, ray parameters, tolerance and binary64 constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`cast`, `castPhysicalShapeRay`, `normalize`, `addScaled`, `add`, `subtract`, `hypotBinary64`) was read in full. Method: Hart (1996) sphere tracing advancing by signed distance up to `reach` (at most `reach / tolerance` steps; stops when `distance <= tolerance` or `next === travelled` in binary64), estimating the outward unit normal by central finite differences with step `max(tolerance, sqrt(EPSILON) * max(|p|))`. Returns `undefined` on miss.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/physics/collision/AutoMovieGeometryPhysicalShapeRay.test.ts on analytic sphere SDFs across scales `0.05..50`, checking surface hits, outward normals, immediate inside hits and misses returning `undefined`.

- satisfied: true

# src/physics/collision/AutoMovieGeometryPhysicalShapeRay.ts#AutoMovieGeometryPhysicalShapeRay.prepare

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`prepare`, `preparePhysicalShapeCast`, `preparePhysicalShapeSpan`, `preparePhysicalShapeFrame`, `readRaySpan`, `spanSphere`, `spanCapsule`, `spanCylinder`, `spanPlanes`, `readPhysicalShapeHull`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `prepare` (src/physics/collision/AutoMovieGeometryPhysicalShapeRay.ts:67) is decided solely by the collider shape, pose and ray arguments.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`prepare`, `preparePhysicalShapeCast`, `preparePhysicalShapeSpan`, `preparePhysicalShapeFrame`, `readRaySpan`, `spanSphere`, `spanCapsule`, `spanCylinder`, `spanPlanes`, `readPhysicalShapeHull`) was read in full. Method: exact analytic line-solid entry/exit intervals in shape-local coordinates (quadratic roots for spheres/capsules/cylinders, half-space slab clipping for boxes and Quickhull convex hulls) with overflow-safe frame composition (`1e140` / quaternion normalization bounds). Returns `undefined` on miss; no tolerance or iteration limit is used.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/physics/collision/AutoMovieGeometryPhysicalShapeRay.test.ts across sphere, box, capsule and hull colliders under rotated/translated poses at scales `1e-2..100`, checking entry hits, inside starts (`distance = 0`), reach misses and side misses (`undefined`).

- satisfied: true

# src/physics/collision/AutoMovieGeometryPhysicalShapeRay.ts#AutoMovieGeometryPhysicalShapeRay.prepareCylinder

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`prepareCylinder`, `prepareCylinderCast`, `spanCylinder`, `spanSphere`, `readRaySpan`, `normalize`, `distance`, `addScaled`, `subtract`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `prepareCylinder` (src/physics/collision/AutoMovieGeometryPhysicalShapeRay.ts:151) is decided solely by the cylinder endpoints, radius and ray arguments.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`prepareCylinder`, `prepareCylinderCast`, `spanCylinder`, `spanSphere`, `readRaySpan`, `normalize`, `distance`, `addScaled`, `subtract`) was read in full. Method: exact intersection of an axial slab `[-halfLength, +halfLength]` with an infinite cylinder solved via 2D disk quadratic (`spanSphere` in the plane orthogonal to `axis`). Returns `undefined` on miss; no tolerance or iteration limit is used.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/physics/collision/AutoMovieGeometryPhysicalShapeRay.test.ts across vertical and oblique cylinders checking barrel hits, flat-cap hits, outward normals and misses (`undefined`).

- satisfied: true

# src/physics/collision/AutoMovieGeometryPhysicalShapeRay.ts#AutoMovieGeometryPhysicalShapeRay.prepareSurface

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`prepareSurface`, `preparePhysicalShapeSurface`, `enclosesVolume`, `preparePhysicalShapeBounds`, `preparePhysicalShapeCast`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `prepareSurface` (src/physics/collision/AutoMovieGeometryPhysicalShapeRay.ts:127) is decided solely by the body's shape list and query ray.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`prepareSurface`, `preparePhysicalShapeSurface`, `enclosesVolume`, `preparePhysicalShapeBounds`, `preparePhysicalShapeCast`) was read in full. Method: outer-surface inward ray cast from the bounding sphere corner of all volume-enclosing shapes (`enclosesVolume` + `preparePhysicalShapeBounds` + exact `preparePhysicalShapeCast`), recording non-volume shapes in `without`, accepting empty shape lists (`read` returns `undefined`), and throwing `RangeError` when all provided shapes lack volume.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/physics/collision/AutoMovieGeometryPhysicalShapeRay.test.ts across empty bodies (`undefined`), mixed valid + zero-volume bodies (`without` populated while reading outermost shape in `+X` and `-X`), and all-degenerate bodies throwing `RangeError`.

- satisfied: true
