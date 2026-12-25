# src/geometry/loft/AutoMovieGeometryContourLoftCurves64.ts#AutoMovieGeometryContourLoftCurves64.at

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`at`, `positiveModulo`, `locateSpan`, `add`, `scale`, `sub`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`at`, `positiveModulo`, `locateSpan`) was read in full. Method: periodic `[0, 1)` arc-length lookup (`positiveModulo(phase, 1) * length`) via binary search (`locateSpan`) and linear segment interpolation (`t = 0` on zero-length segments). Holds no constant beyond 0 to 1 and no tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/geometry/loft/AutoMovieGeometryContourLoftCurves64.test.ts across scales `1e-2`, `1`, `1e2`, confirming wrapped periodic parity.

- satisfied: true

# src/geometry/loft/AutoMovieGeometryContourLoftCurves64.ts#AutoMovieGeometryContourLoftCurves64.centroid

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`centroid`, `add`, `scale`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`centroid`, `add`, `scale`) was read in full. Method: exact arithmetic mean `(1 / n) * sum(p_i)` over the supplied points. Holds no constant beyond 0 to 1 and no tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/geometry/loft/AutoMovieGeometryContourLoftCurves64.test.ts across scales `1e-2`, `1`, `1e2`.

- satisfied: true

# src/geometry/loft/AutoMovieGeometryContourLoftCurves64.ts#AutoMovieGeometryContourLoftCurves64.controls

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`controls`, `AutoMovieGeometryBernsteinSubdivision64.split`, `powBinary64`, `clone`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`controls`, `AutoMovieGeometryBernsteinSubdivision64.split`, `powBinary64`) was read in full. Method: replays the binary half-subdivision (`0.5`) de Casteljau path (`depth <= 30`, matching 31-bit exact integer path indices) from `leaf.original` and caches `leaf.net`; throws when generating restriction metadata is missing or invalid.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/geometry/loft/AutoMovieGeometryContourLoftCurves64.test.ts across scales `1e-2`, `1`, `1e2` plus missing-restriction refusal.

- satisfied: true

# src/geometry/loft/AutoMovieGeometryContourLoftCurves64.ts#AutoMovieGeometryContourLoftCurves64.curve

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`curve`, `AutoMovieGeometrySolidVector.distance`, `hypotBinary64`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`curve`, `AutoMovieGeometrySolidVector.distance`, `hypotBinary64`) was read in full. Method: cumulative Euclidean perimeter prefix sum of a closed polyline via `hypotBinary64` (`450`, `500`, `600` power-of-two scaling exponents). No tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/geometry/loft/AutoMovieGeometryContourLoftCurves64.test.ts across scales `1e-2`, `1`, `1e2`.

- satisfied: true

# src/geometry/loft/AutoMovieGeometryContourLoftCurves64.ts#AutoMovieGeometryContourLoftCurves64.exterior

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`exterior`, `centroid`, `sample`, `curve`, `AutoMovieGeometrySolidVector.distance`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`exterior`, `centroid`, `sample`, `curve`) was read in full. Method: cyclic rotation of a closed polyline to start at the vertex farthest (`hypotBinary64`) from its `64`-point uniform arc-length centroid. No tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/geometry/loft/AutoMovieGeometryContourLoftCurves64.test.ts across scales `1e-2`, `1`, `1e2`, moving an interior slit vertex away from index `0`.

- satisfied: true

# src/geometry/loft/AutoMovieGeometryContourLoftCurves64.ts#AutoMovieGeometryContourLoftCurves64.hasArea

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`hasArea`, `sub`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`hasArea`, `sub`) was read in full. Method: exact non-collinearity predicate checking whether any cross product `(p_1 - p_0) x (p_k - p_0)` has a nonzero coordinate; returns `false` for `< 3` points, coincident points, or collinear points. Holds no constant beyond 0 to 3.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/geometry/loft/AutoMovieGeometryContourLoftCurves64.test.ts across scales `1e-2`, `1`, `1e2` for planar squares (`true`), collinear triples (`false`) and 2-point lines (`false`).

- satisfied: true

# src/geometry/loft/AutoMovieGeometryContourLoftCurves64.ts#AutoMovieGeometryContourLoftCurves64.partition

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`partition`, `controls`, `closest`, `AutoMovieGeometryBernsteinSubdivision64.split`, `AutoMovieGeometrySolidVector.distance`, `powBinary64`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`partition`, `controls`, `closest`, `AutoMovieGeometryBernsteinSubdivision64.split`) was read in full. Method: adaptive midpoint (`0.5`) de Casteljau subdivision (`depth <= 30`) stopping when interior control points lie within `toleranceMm` of the chord segment; throws on nonpositive/`NaN` tolerance, non-increasing restriction, bad metadata, or depth-30 exhaustion.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/geometry/loft/AutoMovieGeometryContourLoftCurves64.test.ts across scales `1e-2`, `1`, `1e2` plus `NaN` tolerance refusal.

- satisfied: true

# src/geometry/loft/AutoMovieGeometryContourLoftCurves64.ts#AutoMovieGeometryContourLoftCurves64.sample

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`sample`, `at`, `positiveModulo`, `locateSpan`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`sample`, `at`) was read in full. Method: evaluates `at(c, i / count + offset)` for `i = 0..count - 1`. Holds no constant beyond 0 to 1 and no tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/geometry/loft/AutoMovieGeometryContourLoftCurves64.test.ts across scales `1e-2`, `1`, `1e2`.

- satisfied: true

# src/geometry/loft/AutoMovieGeometryContourLoftCurves64.ts#AutoMovieGeometryContourLoftCurves64.tessellate

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`tessellate`, `assertCurve64`, `partition`, `controls`, `hasArea`, `AutoMovieGeometryBernsteinSubdivision64.split`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`tessellate`, `assertCurve64`, `partition`, `hasArea`) was read in full. Method: admits closed C0-connected cubic Bezier contour (`assertCurve64`, `64*eps` / `32*eps` checks), partitions every span under `toleranceMm` (`depth <= 30`), and refines collinear knot sets until `hasArea` holds (unless control hull itself has zero transverse extent). Throws on open contours, nonpositive/`NaN` tolerance, disconnected spans, or depth limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/geometry/loft/AutoMovieGeometryContourLoftCurves64.test.ts across scales `1e-2`, `1`, `1e2` plus open-contour and `NaN` tolerance refusals.

- satisfied: true
