# src/physics/collision/AutoMovieGeometryPhysicalHull.ts#AutoMovieGeometryPhysicalHull.IShapeFactory.offset

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

[The placement reader](../../../src/internal/physical-shape/hull/createPhysicalHullShapeFactory.ts) accepts only two position callbacks. Its subtraction has no access to shape vertices, material or the name of either coordinate frame.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

This is the Cartesian difference specified by the factory contract. The first callback supplies the target position, the second the reference position, both in metres and in the same axes. [Vector subtraction](../../../src/internal/vectors/vector3/subtract.ts) forms three component differences with no iteration or scale threshold. A callback exception stops evaluation at that callback.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

[The factory tests](../../../src/physics/collision/AutoMovieGeometryPhysicalHull.test.ts) place a box-like hull and a tetrahedron. For the tetrahedron the world and parent callbacks return unequal offsets on all three axes. At scales 1/8 and 16, applying the opposite translation to the resulting shape recovers the box from the origin to the scaled (2,3,4) corner. The test checks callback order and requires the first callback's exception to propagate unchanged.

- satisfied: true

# src/physics/collision/AutoMovieGeometryPhysicalHull.ts#AutoMovieGeometryPhysicalHull.IShapeFactory.shape

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The [shape constructor](../../../src/internal/physical-shape/hull/createPhysicalHullShapeFactory.ts) passes the declaration's id and material through as data. It uses the factory's identity rotation, the supplied translation and the current local point array. Each read can reuse supplied or constructed faces only for the array they came from.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

[Face construction](../../../src/internal/convex-hull/physical-hull/buildPhysicalHullFaces.ts) groups supporting planes and orders coplanar vertices with Andrew's monotone chain. The weld distance is 1e−12 times the greatest absolute local component in metres. This conflicts with the 1e−9 share of extent described by IAutoMoviePhysicalHullFaces.IHull. The shortcut also uses a four-weld separation test. Reconcile the tolerance contract and show the fast and general paths agree at that boundary before crediting the complete method.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

[The public shape cases](../../../src/physics/collision/AutoMovieGeometryPhysicalHull.test.ts) cover translated and rotated boxes and a tetrahedron with unequal edge lengths. Supplied faces retain identity and the first lazy read yields four tetrahedral planes. The replacement case halves box widths along all three axes at scales 1/8 and 8. Queries along X and Z compare replacement before or after a first read, supplied faces and deleted faces against a fresh shape. A previously prepared reader still returns the original gap.

- satisfied: true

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
