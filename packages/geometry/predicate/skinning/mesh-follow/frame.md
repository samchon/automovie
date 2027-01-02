# src/skinning/mesh-follow/frame.ts#frame

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`frame` forwards its arguments to `src/internal/mesh-follow/operations/frameMeshFace.ts#frameMeshFace`, returning local axes along, off and across a face or null for a collapsed face. It serves every retained face and computes no mass or inertia.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the three local basis axes or null are produced.
- Shape construction: Axes are constructed from the face's vertices and normal/neighbor directions without building a mesh.
- Spatial queries: Only the face and its immediate neighborhood are read.
- Coupling: Along, off and across axes are coupled to face winding so the frame is right-handed according to the helper's convention.
- Numerical decisions: Orthogonalization and normalization use binary64; a collapsed face with zero area returns null.
- Approximation: The result is exact for the face geometry except binary64 rounding.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The computation is per call with no retained cache; the wrapper adds no preparation.

- satisfied: true
