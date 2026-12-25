# src/geometry/surface/AutoMovieGeometryContourSlit64.ts#AutoMovieGeometryContourSlit64.closest

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`closest`, `segmentShare`, `AutoMovieGeometrySolidVector.{dot,distance}`, `engineCurveMath64/{add,sub,scale}`, `hypotBinary64`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `closest` (src/geometry/surface/AutoMovieGeometryContourSlit64.ts:23) is decided by its arguments and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`closest`, `segmentShare`, `AutoMovieGeometrySolidVector`, `hypotBinary64`) was read in full. Method: clamped orthogonal point-to-segment projection `t = clamp(((p - a) · ab) / (ab · ab), 0, 1)` (Ericson *Real-Time Collision Detection*) with Euclidean distance via `hypotBinary64`. A zero-length segment returns `t = 0` and endpoint `a`. There is no tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

src/geometry/surface/AutoMovieGeometryContourSlit64.test.ts, 'projects points onto segments and opens oriented loops along their closest slit across scales', calls `closest` through the public namespace across scales `1e-2`, `1`, `1e2`, verifying interior projection and zero-length segment endpoint retention.

- satisfied: true

# src/geometry/surface/AutoMovieGeometryContourSlit64.ts#AutoMovieGeometryContourSlit64.join

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`join`, `closest`, `segmentShare`, `AutoMovieGeometrySolidVector.{dot,distance}`, `engineCurveMath64/{add,sub,scale}`, `hypotBinary64`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `join` (src/geometry/surface/AutoMovieGeometryContourSlit64.ts:9) is decided by its arguments and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`join`, `closest`, `segmentShare`, `AutoMovieGeometrySolidVector`, `hypotBinary64`) was read in full. Method: exact segment-to-segment closest pair over all edge pairs `(a_i, b_j)` testing all 4 endpoint projections plus the interior common perpendicular `(u, v)` when `det = xx * yy - xy^2 > 0` (Ericson *Real-Time Collision Detection*), opening both closed loops at the global closest pair and notifying `inserted` when a slit lands strictly inside an edge (`0 < t < 1`). There is no tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

src/geometry/surface/AutoMovieGeometryContourSlit64.test.ts, 'projects points onto segments and opens oriented loops along their closest slit across scales', calls `join` through the public namespace across scales `1e-2`, `1`, `1e2` and verifies interior slit midpoint insertion.

- satisfied: true
