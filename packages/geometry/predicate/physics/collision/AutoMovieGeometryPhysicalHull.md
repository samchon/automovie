# src/physics/collision/AutoMovieGeometryPhysicalHull.ts#AutoMovieGeometryPhysicalHull.IShapeFactory.offset

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

`offset` (src/physics/collision/AutoMovieGeometryPhysicalHull.ts:70) declares a signature only. Its name and parameters carry no action, body, body part or kind of object, and it has no constant or branch.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven at the declaration. `offset` (src/physics/collision/AutoMovieGeometryPhysicalHull.ts:70) is a type member that computes nothing; its implementers hold the method, constants and no-value results, and none is cited here. Repair: cite the implementers' statements, or take type declarations out of the claim.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Unproven at the declaration. `offset` (src/physics/collision/AutoMovieGeometryPhysicalHull.ts:70) is a type member that computes nothing; its implementers hold the method, constants and no-value results, and none is cited here. No test is attributed to the signature. Repair: cite the implementers' tests, or take type declarations out of the claim.

- satisfied: false

# src/physics/collision/AutoMovieGeometryPhysicalHull.ts#AutoMovieGeometryPhysicalHull.IShapeFactory.shape

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

`shape` (src/physics/collision/AutoMovieGeometryPhysicalHull.ts:76) declares a signature only. Its name and parameters carry no action, body, body part or kind of object, and it has no constant or branch.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven at the declaration. `shape` (src/physics/collision/AutoMovieGeometryPhysicalHull.ts:76) is a type member that computes nothing; its implementers hold the method, constants and no-value results, and none is cited here. Repair: cite the implementers' statements, or take type declarations out of the claim.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Unproven at the declaration. `shape` (src/physics/collision/AutoMovieGeometryPhysicalHull.ts:76) is a type member that computes nothing; its implementers hold the method, constants and no-value results, and none is cited here. No test is attributed to the signature. Repair: cite the implementers' tests, or take type declarations out of the claim.

- satisfied: false

# src/physics/collision/AutoMovieGeometryPhysicalHull.ts#AutoMovieGeometryPhysicalHull.createShapeFactory

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`createShapeFactory`, `createPhysicalHullShapeFactory`, `identity`, `subtract`, `buildPhysicalHullFaces`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `createShapeFactory` (src/physics/collision/AutoMovieGeometryPhysicalHull.ts:60) is decided solely by the supplied ids, positions, point arrays and optional prebuilt hull.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`createShapeFactory`, `createPhysicalHullShapeFactory`, `identity`, `subtract`, `buildPhysicalHullFaces`) was read in full. Method: factory sharing one identity quaternion with `offset = a() - b()` and lazy `buildPhysicalHullFaces` (Quickhull Barber et al. 1996 + Jolt coplanar merging, Manifold `weldDistance`) materialized on first `.hull` read. No unbounded iteration is used.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/physics/collision/AutoMovieGeometryPhysicalHull.test.ts checking shared identity rotation, `offset`, lazy hull materialization and signed-distance agreement with analytic boxes.

- satisfied: true

# src/physics/collision/AutoMovieGeometryPhysicalHull.ts#AutoMovieGeometryPhysicalHull.prepareNearest

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`prepareNearest`, `prepareReadPhysicalHullPoint`, `prepareReadPhysicalHullFacesPoint`, `buildPhysicalHullFaces`, `physicalHullFlat`, `segmentShare`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `prepareNearest` (src/physics/collision/AutoMovieGeometryPhysicalHull.ts:50) is decided solely by the hull point set, `details` flag and query point.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`prepareNearest`, `prepareReadPhysicalHullPoint`, `prepareReadPhysicalHullFacesPoint`, `buildPhysicalHullFaces`, `physicalHullFlat`, `segmentShare`) was read in full. Method: Quickhull + Jolt coplanar face merging (`buildPhysicalHullFaces`) flattened to plane/edge arrays (`stride = 11`, offsets `0..10`), projecting interior points onto the shallowest face plane and exterior points onto facing face interiors or closest boundary edges (`segmentShare`), with reentrant-safe distance scratch and refusal (`"A hull must span a volume"`) when no faces exist.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/physics/collision/AutoMovieGeometryPhysicalHull.test.ts across boxes and tetrahedra at scales `1e-3..1e3` in both full-contact and scalar (`details: false`) modes (interior, face-exterior and corner-exterior), plus refusal on a coplanar point set.

- satisfied: true
