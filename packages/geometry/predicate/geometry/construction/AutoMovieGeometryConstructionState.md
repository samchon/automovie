# src/geometry/construction/AutoMovieGeometryConstructionState.ts#AutoMovieGeometryConstructionState.restore

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`restore`, `restoreConstructionState`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `restore` (src/geometry/construction/AutoMovieGeometryConstructionState.ts:30) is decided by its arguments, the record it is called on and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`restore`, `restoreConstructionState`) was read in full. Method: restoring the recorded list lengths and fields. It holds no constant beyond 0 to 3 of that definition, and no tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/geometry/construction/AutoMovieGeometryConstructionPublic.test.ts rolling back appended body faces, mesh coordinates, and state map entries.

- satisfied: true

# src/geometry/construction/AutoMovieGeometryConstructionState.ts#AutoMovieGeometryConstructionState.snap

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`snap`, `snapConstructionState`, `solidCycleCopy`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `snap` (src/geometry/construction/AutoMovieGeometryConstructionState.ts:18) is decided solely by its body and state arguments.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`snap`, `snapConstructionState`, `solidCycleCopy`) was read in full. Method: shallow length recording and array cloning of body cycles and state list lengths for rollback. It holds no constant beyond 0 to 1, and no tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/geometry/construction/AutoMovieGeometryConstructionPublic.test.ts capturing and restoring body and state checkpoints.

- satisfied: true
