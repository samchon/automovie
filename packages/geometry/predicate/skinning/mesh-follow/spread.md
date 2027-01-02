# src/skinning/mesh-follow/spread.ts#spread

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`spread` forwards its arguments to `src/internal/mesh-follow/operations/spreadMeshSheet.ts#spreadMeshSheet`, visiting connected faces inside a ball until the visitor stops the walk. It applies to every admitted sheet and radius and computes no mass or inertia.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the connected face visitation result (whether the walk stopped) is produced.
- Shape construction: No shape is constructed; visits traverse existing face connectivity.
- Spatial queries: Connectivity is restricted to faces inside the supplied ball from the prepared sheet bounds, counting only visited faces.
- Coupling: Ball membership and connectivity traversal are coupled so faces outside the ball or disconnected are not entered.
- Numerical decisions: Ball tests use binary64 squared distances against the supplied radius; connectivity uses integer face adjacency.
- Approximation: No approximation is introduced beyond the stated ball test on sheet bounds.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Each call visits with the supplied workspace/visitor and keeps no global state or cache; repeated equal calls perform the same traversal.

- satisfied: true
