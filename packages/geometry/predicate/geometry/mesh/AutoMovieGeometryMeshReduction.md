# src/geometry/mesh/AutoMovieGeometryMeshReduction.ts#AutoMovieGeometryMeshReduction.reduce

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`reduce`, `reduceMesh`, `fillQuadrics`, `readQuadric`, `findOpenVertices`, `chainStar`, `closestPointOnTriangle`, `createIndexMinHeap`, `isEar`, `planarRounding`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `reduce` (src/geometry/mesh/AutoMovieGeometryMeshReduction.ts:25) is decided solely by the mesh positions, triangle indices, error bound and stated QEM constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`reduce`, `reduceMesh`, `fillQuadrics`, `readQuadric`, `findOpenVertices`, `chainStar`, `closestPointOnTriangle`, `createIndexMinHeap`, `isEar`, `planarRounding`) was read in full. Method: Garland & Heckbert (1997) / `meshoptimizer` quadric-error half-edge collapse (`QUADRIC = 11` packed symmetric matrix + weight, `REGULARITY = 1e-7`, `TURN = 0.25` normal-flip bound ~75°) admitted only when Klein, Liebich & Strasser (1996) exact Hausdorff distance to source/removed vertices stays within `error`, with Schroeder et al. (1992) ear-clipping hole fill fallback and boundary/non-manifold locking.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/geometry/mesh/AutoMovieGeometryMeshReduction.test.ts across spheres of radius `100` and `0.1`, open flat sheets, pinched dumbbells, empty meshes and error bounds `1e-3..2`, confirming exact manifold closure, Hausdorff bound and open-edge retention.

- satisfied: true
