# src/geometry/solid/AutoMovieGeometrySolidBodyMerge.ts#AutoMovieGeometrySolidBodyMerge.atlas

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`atlas`, `solidBodyMergeAtlas`, `solidBodyMergeKept`, `prepareSolidCycleChart`, `solidCycleCopy`, `solidCycleFoot`, `solidCycleHeld`, `solidCyclePiece`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `atlas` (src/geometry/solid/AutoMovieGeometrySolidBodyMerge.ts:21) is decided solely by the supplied body faces, trim cycles and optional excluded face index.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`atlas`, `solidBodyMergeAtlas`, `solidBodyMergeKept`, `prepareSolidCycleChart`, `solidCycleCopy`, `solidCycleFoot`, `solidCycleHeld`, `solidCyclePiece`) was read in full. Method: frozen snapshot of body faces and copied trim cycles exposing `kept` (point-in-cycle membership) and `across` (nearest violated-cycle chart projection and affine or exact neighbour transfer). Constants are standard binary64 cycle-bucket indexing masks (`0xffffffff`) and 6-tuple flat array strides (`4`, `5`, `6`).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in `src/geometry/solid/AutoMovieGeometrySolidTrace.test.ts` across unrelated scales (`0.5`, `2`), verifying full atlas, `without` exclusion, and snapshot isolation across subsequent merges.

- satisfied: true

# src/geometry/solid/AutoMovieGeometrySolidBodyMerge.ts#AutoMovieGeometrySolidBodyMerge.kept

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`kept`, `solidBodyMergeKept`, `solidCycleHeld`, `solidCycleReadPolyline`, `solidCycleWindingCrossings`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `kept` (src/geometry/solid/AutoMovieGeometrySolidBodyMerge.ts:55) is decided solely by the supplied face cycles, optional source atlas and chart coordinates `(u, v)`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`kept`, `solidBodyMergeKept`, `solidCycleHeld`, `solidCycleReadPolyline`, `solidCycleWindingCrossings`) was read in full. Method: conjunction of original source-atlas `kept` and signed winding/ray-crossing cycle membership (`solidCycleHeld`, `1e-9` boundary tolerance and stride-6 edge table constants `4`, `5`, `6`), returning explicit geometry refusal findings if any cycle read fails.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in `src/geometry/solid/AutoMovieGeometrySolidTrace.test.ts` across unrelated scales (`0.5`, `2`), distinguishing untrimmed faces, cut hole interiors (`false`) and kept host regions (`true`).

- satisfied: true

# src/geometry/solid/AutoMovieGeometrySolidBodyMerge.ts#AutoMovieGeometrySolidBodyMerge.merge

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`merge`, `solidBodyMergeMerge`, `solidBodyMergeAtlas`, `solidMergeCreate`, `solidDiffCreate`, `solidBlendChainOf`, `solidChainSurface`, `solidClipRail`, `solidClipTrim`, `AutoMovieGeometryConstructionRelativeTolerance`) was read in full. `AutoMovieGeometryConstructionRelativeTolerance` now defines a pure dimensionless relative geometric tolerance (`5e-3` of the supplied outline's span) with zero subject knowledge; no declaration in the closure references any action, body, body part or scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`merge`, `solidBodyMergeMerge`, `solidBodyMergeAtlas`, `solidMergeCreate`, `solidDiffCreate`, `solidBlendChainOf`, `solidChainSurface`, `solidClipRail`, `solidClipTrim`) was read in full. Method: transactional merge/diff composing a solid join, publishing its quintic Hermite blend chain (`count >= 8`, multiple of `4`, diagnostic severity `level: 6`), sampling host/part rails, and clipping host cycles, with exact checkpoint rollback of face count, copied cycles and mesh buffer lengths on every returned failure or invalid/non-integer part index.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in `src/geometry/solid/AutoMovieGeometrySolidTrace.test.ts` across unrelated scales (`0.5`, `2`) for full merge and host trimming, plus rollback verification on negative, out-of-range, `NaN` and fractional `part.index` refusals.

- satisfied: true
