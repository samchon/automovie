# src/geometry/solid/AutoMovieGeometrySolidMeshIncidence.ts#AutoMovieGeometrySolidMeshIncidence.walks

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`walks`, `solidMeshIncidenceWalks`, `solidMeshIncidencePrepare`, `orientSolidChart`, `orient2d`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `walks` (src/geometry/solid/AutoMovieGeometrySolidMeshIncidence.ts:25) is decided solely by the supplied vertex chart map, split constraint segments and optional period.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`walks`, `solidMeshIncidenceWalks`, `solidMeshIncidencePrepare`, `orientSolidChart`, `orient2d`) was read in full. Method: exact counterclockwise cyclic half-edge ordering around each vertex using Shewchuk adaptive exact `orient2d` (`orientSolidChart`, Shewchuk 1997 binary64 error-bound constants `4`, `5`, `8`, `1e-135`), walking clockwise twin successors to extract every directed boundary component and its periodic cover winding; missing vertices or invalid segments return explicit geometry refusal findings.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in `src/geometry/solid/AutoMovieGeometrySolidOperations.test.ts` across scaled (`0.5`, `3`) planar constraint squares returning both boundary walks, plus refusal on a segment referencing a missing vertex ID.

- satisfied: true
