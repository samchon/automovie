# src/geometry/loft/AutoMovieGeometryLoftStations.ts#AutoMovieGeometryLoftStations.bisect

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`bisect`, `ring`, `PROBES`, `AutoMovieGeometryConstructionRelativeTolerance`) was read in full. `AutoMovieGeometryConstructionRelativeTolerance` carries only a dimensionless relative tolerance (`5e-3`); no declaration in the closure carries any action, body, body part or scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`bisect`, `ring`, `PROBES`) was read in full. Method: recursive midpoint interval bisection between principal layers comparing midpoint sections against end-ring averages across `PROBES = 48` uniform phases until squared Euclidean departure is at most `tolerance^2` or recursion reaches `depth` (default `8`), propagating any ring evaluation refusal finding.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in `src/geometry/loft/AutoMovieGeometryLoftStations.test.ts` and `src/geometry/loft/AutoMovieGeometryLoftWave28.test.ts` across ellipsoids and scaled (`0.5`, `3`) rotated-frame chains, confirming midpoint error bounds and `depth = 0` cap behavior.

- satisfied: true
