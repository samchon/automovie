# src/geometry/solid/AutoMovieGeometrySolidMeshWrite.ts#AutoMovieGeometrySolidMeshWrite.emit

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`emit`, `solidMeshWriteEmit`, `solidMeshWriteNormal`, `AutoMovieGeometrySolidVector.{norm,dot,cross,sub}`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`emit`, `solidMeshWriteEmit`, `solidMeshWriteNormal`) was read in full. Method: selects winding flip either from an explicit scalar sign (`sign < 0`) or by dotting the largest-area triangle's chord normal against `sign(best)`, then appends consistently oriented index triples to `mesh.indices`. No tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/geometry/solid/AutoMovieGeometrySolidMeshWrite.test.ts across scales `0.1`, `1`, `10` for both explicit sign and orientation callback.

- satisfied: true

# src/geometry/solid/AutoMovieGeometrySolidMeshWrite.ts#AutoMovieGeometrySolidMeshWrite.facing

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`facing`, `solidMeshWriteFacing`, `solidMeshWriteOutward`, `AutoMovieGeometrySolidVector.norm`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`facing`, `solidMeshWriteFacing`, `solidMeshWriteOutward`) was read in full. Method: sums unit outward analytic normals (`solidMeshWriteOutward` normalized by Euclidean norm) across the triangle's three vertices on `surface`, propagating any structured surface evaluation refusal.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/geometry/solid/AutoMovieGeometrySolidMeshWrite.test.ts across scales `0.1`, `1`, `10` plus surface-evaluation refusal propagation.

- satisfied: true

# src/geometry/solid/AutoMovieGeometrySolidMeshWrite.ts#AutoMovieGeometrySolidMeshWrite.normal

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`normal`, `solidMeshWriteNormal`, `AutoMovieGeometrySolidVector.{cross,sub}`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`normal`, `solidMeshWriteNormal`) was read in full. Method: unnormalized chord-triangle cross product `(p1 - p0) x (p2 - p0)`. Holds no constant above 3 and no tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/geometry/solid/AutoMovieGeometrySolidMeshWrite.test.ts across scales `0.1`, `1`, `10`.

- satisfied: true

# src/geometry/solid/AutoMovieGeometrySolidMeshWrite.ts#AutoMovieGeometrySolidMeshWrite.outward

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`outward`, `solidMeshWriteOutward`, `AutoMovieGeometrySolidVector.cross`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`outward`, `solidMeshWriteOutward`) was read in full. Method: evaluates `surface.orientation * (S_u x S_v)` from `surface.jet1` (when present) or `surface.jet`, propagating any structured evaluation refusal. Holds no constant above 3 and no tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/geometry/solid/AutoMovieGeometrySolidMeshWrite.test.ts across scales `0.1`, `1`, `10`, both orientations (`+1`, `-1`), and refusal propagation.

- satisfied: true

# src/geometry/solid/AutoMovieGeometrySolidMeshWrite.ts#AutoMovieGeometrySolidMeshWrite.owner

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`owner`, `solidMeshWriteOwner`, `solidMeshTessellatePoint`, `solidSurfacePoint`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `owner` (src/geometry/solid/AutoMovieGeometrySolidMeshWrite.ts:21) is decided by its arguments, the record it is called on and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`owner`, `solidMeshWriteOwner`, `solidMeshTessellatePoint`, `solidSurfacePoint`) was read in full. Method: appending to the mesh arrays, one owner per surface name. It holds no constant beyond 0 to 3 of that definition, and no tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/geometry/solid/AutoMovieGeometrySolidMeshWrite.test.ts covering registration and deduplication by name.

- satisfied: true

# src/geometry/solid/AutoMovieGeometrySolidMeshWrite.ts#AutoMovieGeometrySolidMeshWrite.vertex

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`vertex`, `solidMeshWriteVertex`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `vertex` (src/geometry/solid/AutoMovieGeometrySolidMeshWrite.ts:29) is decided by its arguments, the record it is called on and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`vertex`, `solidMeshWriteVertex`) was read in full. Method: appending to the mesh arrays, one owner per surface name. It holds no constant beyond 0 to 3 of that definition, and no tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/geometry/solid/AutoMovieGeometrySolidMeshWrite.test.ts across scales `0.1`, `1`, `10`.

- satisfied: true
