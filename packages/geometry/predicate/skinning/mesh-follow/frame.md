# src/skinning/mesh-follow/frame.ts#frame

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`src/internal/mesh-follow/operations/frameMeshFace.ts` takes an ordered triangle to the axes used by `src/internal/mesh-follow/bindMeshPoint.ts`. Physics's `prepareGarmentCarriers` uses the null result to reject a collapsed carrier.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Applied. Only three position rows enter the local axes. No neighboring normals or mass are prepared.
- Shape construction: Applied. Two edge differences and two cross products suffice. A mesh-wide normal pass would inspect F triangles for one requested frame.
- Spatial queries: Inapplicable. The supplied rows already identify the witness.
- Coupling: Applied. The first axis follows AB. The second normalizes AC cross AB. Crossing the second with the first supplies the last axis using that same orientation.
- Numerical decisions: Applied. Each cross component subtracts two products of coordinate differences. The 32-epsilon guard times edge length and the largest other component exceeds the error of those differences, products, subtraction and norm. Tiny or nonfinite norms and uncertain area take one `finiteBinary64Grid` of the nine original coordinates. Three integer minors vanish together exactly for a collapsed face. Otherwise `unit` divides by the largest absolute component before normalization, leaving at least one component of magnitude one even for area 2^-1200.
- Approximation: Inapplicable. The frame is defined on the given triangle.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The operation computes one frame directly. `prepareMeshFollow` stores local offsets at binding and `followMesh` reads frames at the current pose. No coordinate-dependent frame persists inside this public operation after the call.

- satisfied: true
