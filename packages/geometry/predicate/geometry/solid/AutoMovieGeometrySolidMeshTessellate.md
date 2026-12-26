# src/geometry/solid/AutoMovieGeometrySolidMeshTessellate.ts#AutoMovieGeometrySolidMeshTessellate.bridge

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`bridge`, `solidMeshTessellateBridge`, `solidMeshLoopAligned`, `solidMeshLoopArc`, `solidZipBand`, `solidMeshWriteNormal`, `AutoMovieGeometrySolidVector`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`bridge`, `solidMeshTessellateBridge`, `solidMeshLoopAligned`, `solidZipBand`) was read in full. Method: aligns `cycle` to `ring` by nearest start and chord-arclength quarter turn (`solidMeshLoopAligned`), zips the two closed sequences (`solidZipBand`), and orients the strip so the largest-area triangle normal agrees with `out`. No tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/geometry/solid/AutoMovieGeometrySolidMeshTessellate.test.ts across scales `0.1`, `1`, `10`.

- satisfied: true

# src/geometry/solid/AutoMovieGeometrySolidMeshTessellate.ts#AutoMovieGeometrySolidMeshTessellate.close

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`close`, `solidMeshTessellateClose`, `solidMeshWriteEmit`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`close`, `solidMeshTessellateClose`, `solidMeshWriteEmit`) was read in full. Method: emits endpoint fan triangles into `mesh.indices` with sign `-surface.orientation * (inverted ? -1 : 1)`. Holds no constant above 3 and no tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/geometry/solid/AutoMovieGeometrySolidMeshTessellate.test.ts across scales `0.1`, `1`, `10`.

- satisfied: true

# src/geometry/solid/AutoMovieGeometrySolidMeshTessellate.ts#AutoMovieGeometrySolidMeshTessellate.point

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`point`, `solidMeshTessellatePoint`, `solidSurfacePoint`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `point` (src/geometry/solid/AutoMovieGeometrySolidMeshTessellate.ts:28) is decided by its arguments, the record it is called on and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`point`, `solidMeshTessellatePoint`, `solidSurfacePoint`) was read in full. Method: the surface's own point reader, else its jet; a refused sample stays refused. It holds no constant beyond 0 to 3 of that definition, and no tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/geometry/solid/AutoMovieGeometrySolidMeshTessellate.test.ts across scales `0.1`, `1`, `10`.

- satisfied: true

# src/geometry/solid/AutoMovieGeometrySolidMeshTessellate.ts#AutoMovieGeometrySolidMeshTessellate.seam

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`seam`, `solidMeshTessellateSeam`, `solidMeshTessellatePoint`, `solidMeshWriteOwner`, `solidMeshWriteVertex`, `solidMeshWriteEmit`, `refuseGeometry`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`seam`, `solidMeshTessellateSeam`, `solidMeshTessellatePoint`, `solidMeshWriteEmit`) was read in full. Method: validates periodic blend orientation, positive finite period/length, positive integer rows and strictly increasing half-period phase gaps, evaluates host/blend/part grid strips atomically (rolling back mesh buffers on any evaluation refusal), and emits consistently oriented strip triangles.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/geometry/solid/AutoMovieGeometrySolidMeshTessellate.test.ts across scales `0.1`, `1`, `10` plus `Infinity` period and `NaN` phase refusals.

- satisfied: true
