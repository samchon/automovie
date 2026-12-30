# src/geometry/surface/AutoMovieGeometrySubdivisionCage.ts#AutoMovieGeometrySubdivisionCage.evaluate

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[AutoMovieGeometrySubdivisionCage.evaluate](../../../src/geometry/surface/AutoMovieGeometrySubdivisionCage.ts), through [evaluateSubdivisionCage.ts](../../../src/internal/subdivision-cage/evaluateSubdivisionCage.ts), subdivides quad cages and optionally fits limit positions. It preserves pinned rims and creases and reports extraordinary vertices, shrinkage and convergence.

[AutoMovieGeometrySubdivisionCage.test.ts](../../../src/geometry/surface/AutoMovieGeometrySubdivisionCage.test.ts) covers a cube, mixed valence 3, 4 and 5, fixed corners, crease masks and iteration exhaustion. The earlier run passed four cases.

The current changes remain unverified. Independent controls and affected consumer suites remain unverified for this page.

Related assertions appear in `src/geometry/surface/AutoMovieGeometrySubdivisionCage.test.ts#insufficient iteration cap reports an explicit non-converged fit finding` and `src/geometry/surface/AutoMovieGeometrySubdivisionCage.test.ts#cyclically rotating quads and renumbering vertices preserves subdivided face and edge ownership` and `src/geometry/surface/AutoMovieGeometrySubdivisionCage.test.ts#matches independent exact linear limit solve across mixed valence 3/4/5 cage, obeys 1-4-1 creases and pinned rims, scales across 1e-6..1e3, and converges across levels`.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Omit target fitting without targets. With no extraordinary vertices the triangle-normal buffer and edge tracking are omitted, avoiding six doubles per final quad. Otherwise only incident triangles write those normals. Each requested level produces four children per quad with no mass calculation.
- Shape construction: Use one edge identity and shared midpoint per undirected edge. Compare the crease subdivision stencil 1,6,1 over eight and limit stencil 1,4,1 over six. Check the final triangle owners and fixed rim coordinates.
- Spatial queries: Topological incidence determines neighbours. A spatial weld would conflate coincident chart vertices. Each level selects [exact edge keys](../../../src/internal/mesh-topology/physicalMeshPartition/createMeshEdgeKey.ts) for its own vertex count. Above the safe squared stride a delimited pair retains both endpoint ordinals. Compare assignments after cyclic permutations and renumbering.
- Coupling: Pinned coordinates are fixed. The free limit stencil couples neighbouring controls. Compare damped Richardson and BiCGSTAB results with independent elimination on the 22-vertex mixed cage. Require original target residuals within the requested tolerance.
- Numerical decisions: Check the iteration cap and divergence diagnostics independently of folded faces. The dot product of two different nearly parallel normals can round to one. [maximumNormalAngle](../../../src/internal/mesh-topology/maximumNormalAngle.ts) orders the cross magnitude and dot by quadrant and determinant. Only the maximum needs an inverse tangent. Compare scaled inputs and cyclic face order. A relative cross-product threshold diagnoses folds without proving an exact topology sign.
- Approximation: Compare limit-projected positions with the generating stencils after fitting. Track maximum extraordinary dihedral across levels separately from position error. A capped solve must preserve its residual.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Reuse the adjacency and flat coordinate buffers within each level. A crease or pin edit changes the applicable stencil. Compare edits and undo against fresh subdivision, recording evaluation counts and ordered convergence diagnostics.

- satisfied: false
