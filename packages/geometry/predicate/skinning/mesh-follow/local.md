# src/skinning/mesh-follow/local.ts#local

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Physics calls this operation from src/internal/garment-carry/prepareGarmentTouch.ts in near. Geometry's src/internal/mesh-follow/localMeshPlace.ts returns the nearest encountered face, squared distance and shares. Physics reads the normal and applies the sign and response. This is a local walk, so a closer disconnected sheet does not move the attachment.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Applied. Starting from one face, only the winner expands its incident lists. No hierarchy, mass or normals are built.
- Shape construction: Inapplicable. The positions and indexed triangles are supplied.
- Spatial queries: Applied. Each move decreases the ordered pair of adjusted distance and ordinal. The stamp permits at most F projections for F encountered faces, against three visits per triangle in a full scan of all its incident vertex lists. An isolated face needs one projection even with D disconnected triangles, against D+1 globally. The shared edge belongs to the lower retained ordinal on a tie.
- Coupling: Applied. localMeshPlace saves all three weights with each new incumbent before the next measure overwrites them. The final witness thus needs no repeat projection.
- Numerical decisions: Applied. src/internal/mesh-follow/prepareMeshDistance.ts compares disjoint residual intervals directly and refines overlapping trials at most once per face. Equal offsets cancel. For unequal offsets, farther encloses both square roots before monotone subtraction, then compareSeparationGaps compares exact radicals on overlap. Reversing the winding leaves each projected point unchanged.
- Approximation: Applied. closestPointOnTriangle supplies a rounded witness. Its squared error bound of 2^-40 times the squared component sum is doubled for interval construction. A saturated square supplies no positive lower bound. Selection uses the exact fallback where the interval cannot decide.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

prepareGarmentTouch.beginVisit changes the stamp before each walk and clears marks on wraparound. The caller retains the incidence table while connectivity is unchanged. localMeshPlace starts a new distance query with current positions and offsets each time. Reversing a pose therefore reuses the same lists without reusing a prior winner.

- satisfied: true
