# src/geometry/surface/AutoMovieGeometrySubdivisionCage.ts#AutoMovieGeometrySubdivisionCage.evaluate

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[AutoMovieGeometrySubdivisionCage.evaluate](../../../src/geometry/surface/AutoMovieGeometrySubdivisionCage.ts) uses [evaluateSubdivisionCage](../../../src/internal/subdivision-cage/evaluateSubdivisionCage.ts) to subdivide a quad cage by the Catmull-Clark rules. Geometry respects the caller's creases and pins and fits free controls only when the caller supplies targets for their limit positions. Only Human's [layout comparison test](../../../../human/src/internal/profile-loft/layout/compareHumanJunctionLayouts.test.ts) calls the [junction trial](../../../../human/src/internal/test/layout/evaluateHumanJunctionTrial.ts). The trial reads the mesh, fit report and work counts and rejects a cage if the fit fails to converge.

Owners, charts and targets must match the vertices in number, and a face may name only known vertices. Anything else raises a RangeError.

`src/geometry/surface/AutoMovieGeometrySubdivisionCage.test.ts#insufficient iteration cap reports an explicit non-converged fit finding` checks the refusal to claim convergence. `src/geometry/surface/AutoMovieGeometrySubdivisionCage.test.ts#cyclically rotating quads and renumbering vertices preserves subdivided face and edge ownership` checks attribution. No test covers a wrong owner, chart or target count, an unknown face vertex or a pinned vertex whose target lies elsewhere. The cited tests have not run on this source, and independent review is outstanding.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. Without targets no fit runs. Without `projectToLimit` no limit stencil is evaluated after the last level. Triangle normals and edge tracking for the reported angle exist only when the cage has an extraordinary vertex. No mass is computed. `evaluations` returns the count.
- Shape construction: Reviewed and applied. Each level makes one point per face, one per edge and one per old vertex. An edge that does not join exactly two faces is sharp, so a third face is not ignored by the smooth edge rule. A crease takes the 1, 6, 1 mask over eight and the limit mask 1, 4, 1 over six. Only the named vertices are pinned. Where one crease ends inside the surface, [weighCageDart](../../../src/internal/subdivision-cage/weighCageDart.ts) gives the limit weights as the left eigenvector of the actual step, because the smooth weights do not hold there.
- Spatial queries: Reviewed, and it does not apply. Incidence gives every neighbour, so nothing is searched. [createMeshEdgeKey](../../../src/internal/mesh-topology/physicalMeshPartition/createMeshEdgeKey.ts) keeps edge identities distinct at every vertex count.
- Coupling: Reviewed and applied. The limit stencil couples neighbouring controls in a nonsymmetric sparse system, so the targets cannot be reached one by one. [fitCageLimits](../../../src/internal/subdivision-cage/fitCageLimits.ts) takes one damped step, then BiCGSTAB. Pinned rows are removed from the residual. A step costs at most two stencil passes, plus one where the result is measured. The iteration ends at the caller's tolerance or cap.
- Numerical decisions: Reviewed and applied. The running residual only steers the iteration. The published error is measured on the published controls, which are the best of all measured ones. Residuals are scaled by a power of two before their products, so a very large or small cage cannot pass as converged through overflow or underflow. A stop without a direction, a divergence, an exhausted cap and a missed pin have separate reasons. The fold test compares a cross length with the product of the scaled edge lengths.
- Approximation: Reviewed and applied. The tolerance bounds the distance of limit positions from their targets at cage vertices, and the report returns that distance. It does not bound the surface between them. The mesh of a finite level differs from the limit surface unless it is projected, and its facets differ from it even then. The operation returns no bound for either. The caller chooses the levels, and the junction trial measures the mesh at its own probes in millimetres.

`src/geometry/surface/AutoMovieGeometrySubdivisionCage.test.ts#limit-surface fitting cancels Catmull-Clark shrinkage on a closed cage with extraordinary vertices` checks fit and projection on a cube. `src/geometry/surface/AutoMovieGeometrySubdivisionCage.test.ts#matches independent exact linear limit solve across mixed valence 3/4/5 cage, obeys 1-4-1 creases and pinned rims, scales across 1e-6..1e3, and converges across levels` checks positions against stencils assembled in the test. `src/internal/subdivision-cage/weighCageDart.test.ts#the limit of a vertex where a crease ends is where many explicit steps take it` repeats the subdivision step round crease ends of three to seven faces.

No test compares a published error with an independent measurement after an early stop. None covers an edge of three faces, a smooth edge between pins or extreme cage sizes. The cited tests have not run on this source, and independent review is outstanding.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

One set of vertex links serves every pass of the fit, and the projection at level zero. [writeCageLimits](../../../src/internal/subdivision-cage/writeCageLimits.ts) is the only limit stencil, used by the fit and by the projection. Dart weights are computed once per link set. The links are built anew at the final level only when the projection needs them.

The operation retains nothing between calls. An edit of one target fits the whole cage again from its given controls, and an undo gives the first answer. That suits the trial, which evaluates each cage once. Appearance and mass are not inputs.

`src/geometry/surface/AutoMovieGeometrySubdivisionCage.test.ts#matches independent exact linear limit solve across mixed valence 3/4/5 cage, obeys 1-4-1 creases and pinned rims, scales across 1e-6..1e3, and converges across levels` repeats a call and compares the whole result. No test edits a target and restores it. The cited tests have not run on this source, and independent review is outstanding.

- satisfied: true
