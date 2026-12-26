# src/geometry/loft/AutoMovieGeometryLoftCapSource.ts#AutoMovieGeometryLoftCapSource.at

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`at`, `at`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `at` (src/geometry/loft/AutoMovieGeometryLoftCapSource.ts:27) is decided by its arguments, the record it is called on and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`at`, `at`) was read in full. Method: a lookup of the chain's end stations and retained cap sources; `null` means no cap holds the station. It holds no constant beyond 0 to 3 of that definition, and no tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/geometry/loft/AutoMovieGeometryLoftSection.test.ts across scales `0.1`, `1`, `10` for both cap-interior and non-cap `null` stations.

- satisfied: true

# src/geometry/loft/AutoMovieGeometryLoftCapSource.ts#AutoMovieGeometryLoftCapSource.bounds

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`bounds`, `bounds`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `bounds` (src/geometry/loft/AutoMovieGeometryLoftCapSource.ts:22) is decided by its arguments, the record it is called on and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`bounds`, `bounds`) was read in full. Method: a lookup of the chain's end stations and retained cap sources; `null` means no cap holds the station. It holds no constant beyond 0 to 3 of that definition, and no tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/geometry/loft/AutoMovieGeometryLoftSection.test.ts across scales `0.1`, `1`, `10`.

- satisfied: true

# src/geometry/loft/AutoMovieGeometryLoftCapSource.ts#AutoMovieGeometryLoftCapSource.retain

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`retain`, `binding`, `check`, `validateSectionSource`, `validateFrameSource`, `refuseGeometry`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`retain`, `binding`, `check`) was read in full. Method: attaches serialized cap-source snapshots to each closed pole on chains carrying `nativeSource` and validates end-station monotonicity, `4`-quarter section binding, frame source, pole point coordinates and absence of lift once via `check`; returns unchanged chain without `nativeSource` or structured refusal if stale/malformed.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/geometry/loft/AutoMovieGeometryLoftSection.test.ts across scales `0.1`, `1`, `10`.

- satisfied: true
