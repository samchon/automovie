# src/geometry/solid/AutoMovieGeometrySolidBody.ts#AutoMovieGeometrySolidBody.atlas

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`atlas`, `solidBodyMergeAtlas`, `solidBodyMergeKept`, `prepareSolidCycleChart`, `solidCycleCopy`, `solidCycleFoot`, `solidCycleHeld`, `solidCyclePiece`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`atlas`, `solidBodyMergeAtlas`, `solidBodyMergeKept`, `prepareSolidCycleChart`) was read in full. Method: snapshots detached face cycles (excluding optional `without` index), flips orientations of inverted diff cutters, lazily builds `6`-float prepared cycle charts (`0xffffffff` phase bucket sentinel), and routes `kept`/`across` through source atlases and nearest violated-cycle boundary feet.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/geometry/solid/AutoMovieGeometrySolidBody.test.ts across scales `0.1`, `1`, `10` including full and `without`-excluded atlases.

- satisfied: true

# src/geometry/solid/AutoMovieGeometrySolidBody.ts#AutoMovieGeometrySolidBody.create

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`create`, `solidBodyCreate`, `solidMeshCreate`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `create` (src/geometry/solid/AutoMovieGeometrySolidBody.ts:41) is decided by its arguments, the record it is called on and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`create`, `solidBodyCreate`, `solidMeshCreate`) was read in full. Method: record construction and a test of the face's own cycles. It holds no constant beyond 0 to 3 of that definition, and no tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/geometry/solid/AutoMovieGeometrySolidBody.test.ts across scales `0.1`, `1`, `10`.

- satisfied: true

# src/geometry/solid/AutoMovieGeometrySolidBody.ts#AutoMovieGeometrySolidBody.draw

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`draw`, `solidBodyDraw`, `solidMeshFace`, `gridSolidMesh`, `solidMeshPlanTriangulate`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`draw`, `solidBodyDraw`, `solidMeshFace`, `gridSolidMesh`, `solidMeshPlanTriangulate`) was read in full. Method: tessellates each face on its trimmed chart grid (`solidMeshFace`, adaptive midpoint subdivision with `GRID_SOLID_MESH_BEND = 0.9`, constrained triangulation with `4096` guard) into `body.mesh`, returning per-face open boundaries and structured `IDrawError` findings on any refused face.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/geometry/solid/AutoMovieGeometrySolidBody.test.ts across scales `0.1`, `1`, `10`.

- satisfied: true

# src/geometry/solid/AutoMovieGeometrySolidBody.ts#AutoMovieGeometrySolidBody.ended

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`ended`, `solidBodyEnded`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `ended` (src/geometry/solid/AutoMovieGeometrySolidBody.ts:96) is decided by its arguments, the record it is called on and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`ended`, `solidBodyEnded`) was read in full. Method: record construction and a test of the face's own cycles. It holds no constant beyond 0 to 3 of that definition, and no tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/geometry/solid/AutoMovieGeometrySolidBody.test.ts for both `"start"` and `"end"` queries.

- satisfied: true

# src/geometry/solid/AutoMovieGeometrySolidBody.ts#AutoMovieGeometrySolidBody.publish

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`publish`, `solidBodyPublish`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`publish`, `solidBodyPublish`) was read in full. Method: deduplicates referenced mesh boundary vertices into dense `points` indexed by owner chain name and chart coordinates, emitting detached per-face cycles and optional domain loops/grid bounds. Holds no constant above 3 and no tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/geometry/solid/AutoMovieGeometrySolidBody.test.ts across scales `0.1`, `1`, `10`.

- satisfied: true
