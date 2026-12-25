# src/geometry/surface/AutoMovieGeometrySurfacePatch.ts#AutoMovieGeometrySurfacePatch.lay

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`lay`, `layPatch`, `spanPatchBoundaries`, `readPatchRim`, `sizePatchEdges`, `refinePatchMesh`, `smoothPatch`, `roughenPatch`, `measurePatchErrors`, `measurePatchMove`, `patchNormals`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `lay` (src/geometry/surface/AutoMovieGeometrySurfacePatch.ts:25) is decided solely by the supplied boundary curves, deviation tolerance and optional vertex budget.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`lay`, `layPatch`, `spanPatchBoundaries`, `readPatchRim`, `sizePatchEdges`, `refinePatchMesh`, `smoothPatch`, `roughenPatch`, `measurePatchErrors`, `measurePatchMove`, `patchNormals`) was read in full. Method: oriented boundary triangulation (`spanPatchBoundaries`) followed by damped biharmonic/Willmore surface fairing (`FIRST_DAMPING = 400`, `LEAST_DAMPING = 4`, `SETTLED_SHARE = 1/16`, `LONGEST_EDGE_SHARE = 1/4`, `ROUGH_STEPS = 2`, `MESH_STEPS = 2`, refinement cap `20`) until refinement movement falls within `deviation`. Empty/degenerate boundaries, non-positive/non-finite deviation, or non-orientable boundaries return explicit geometry refusal findings.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in `src/geometry/surface/AutoMovieGeometrySurfaceWave28.test.ts` across scaled (`0.5`, `4`) and rotated 3D boundary loops, plus refusals on empty boundaries, `Infinity` deviation and `NaN` deviation.

- satisfied: true
