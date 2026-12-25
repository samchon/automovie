# src/geometry/solid/AutoMovieGeometrySolidMesh.ts#AutoMovieGeometrySolidMesh.create

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`create`, `solidMeshCreate`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `create` (src/geometry/solid/AutoMovieGeometrySolidMesh.ts:16) is decided by its arguments, the record it is called on and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`create`, `solidMeshCreate`) was read in full. Method: allocation of empty arrays. It holds no constant beyond 0 to 3 of that definition, and no tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in `src/geometry/solid/AutoMovieGeometrySolidMesh.test.ts` (detached empty buffer allocation and integration with `face` and `evaluate` across unrelated scales and rotated axes).

- satisfied: true

# src/geometry/solid/AutoMovieGeometrySolidMesh.ts#AutoMovieGeometrySolidMesh.evaluate

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`evaluate`, `solidMeshEvaluate`, `refuseGeometry`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `evaluate` (src/geometry/solid/AutoMovieGeometrySolidMesh.ts:32) is decided solely by the supplied mesh buffers and vertex index.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`evaluate`, `solidMeshEvaluate`, `refuseGeometry`) was read in full. Method: stride-3 coordinate lookup (`3 * index`) delegating to the registered vertex owner's `point(u, v)` evaluator, returning a refusal finding when no owner or chart coordinate exists at that index. No constant beyond stride `3` or heuristic tolerance appears.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in `src/geometry/solid/AutoMovieGeometrySolidMesh.test.ts` across scaled and rotated flat and cylindrical faces, including refusal cases for empty mesh, negative, out-of-range, fractional and `NaN` indices.

- satisfied: true

# src/geometry/solid/AutoMovieGeometrySolidMesh.ts#AutoMovieGeometrySolidMesh.face

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`face`, `solidMeshFace`, `gridSolidMesh`, `solidMeshPlanTriangulate`, `openSolidMesh`, `solidMeshIncidence`, `solidMeshWrite*`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `face` (src/geometry/solid/AutoMovieGeometrySolidMesh.ts:24) is decided solely by the supplied mesh, face specification and analytic surface callbacks.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`face`, `solidMeshFace`, `gridSolidMesh`, `solidMeshPlanTriangulate`, `openSolidMesh`, `solidMeshIncidence`, `solidMeshWrite*`) was read in full. Method: chart-grid sampling, constrained Delaunay / ear-clipping triangulation with periodic lifting and directed-incidence ledger validation, emitting canonical sorted vertex triples only after all checks succeed. Named work caps (`4096` split limit, `GRID_SOLID_MESH_BEND` = `0.9` cosine threshold) return explicit geometry refusal findings rather than silently corrupting the mesh.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in `src/geometry/solid/AutoMovieGeometrySolidMesh.test.ts` across scaled (`0.5`, `4`) and rotated planar and periodic cylindrical faces, plus refusal on invalid authoritative trim vertex IDs.

- satisfied: true
