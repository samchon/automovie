# src/geometry/solid/AutoMovieGeometrySolidSplit.ts#AutoMovieGeometrySolidSplit.splitByPlane

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`splitByPlane`, `solidSplitSplitByPlane`, `solidSplitPrepareDistance`, `solidSplitIntersect`, `solidSplitWriteCaps`, `solidSplitClosed`, `measureMeshPieces`, `weldPoints`, `meshWeldDistance`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `splitByPlane` (src/geometry/solid/AutoMovieGeometrySolidSplit.ts:51) is decided solely by the supplied triangle mesh and oriented cutting plane.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`splitByPlane`, `solidSplitSplitByPlane`, `solidSplitPrepareDistance`, `solidSplitIntersect`, `solidSplitWriteCaps`, `solidSplitClosed`, `measureMeshPieces`, `weldPoints`, `meshWeldDistance`) was read in full. Method: exact rational signed-distance plane clipping and dual-winding planar capping (DOI `10.5220/0006097201870194` §§4.2–4.5), verifying closed manifold source shells (`measureMeshPieces`, bitmask `16`, spatial hash `weldPoints` with `32`/`1024`/Knuth `0x9e3779b1`) and refusing non-rigid inputs, non-finite/zero plane normals, vertex-touching planes, or open shells with explicit geometry findings.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in `src/geometry/solid/AutoMovieGeometrySolidOperations.test.ts` across scaled (`0.5`, `3`) closed boxes split along orthogonal planes (two closed halves and single-side miss), plus refusals on zero normal, `NaN` normal, vertex-touching plane and open triangle shell.

- satisfied: true
