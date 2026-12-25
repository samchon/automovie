# src/geometry/loft/AutoMovieGeometryConvexSupportLoft.ts#AutoMovieGeometryConvexSupportLoft.isValidControls

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`isValidControls`, `isValidControls`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `isValidControls` (src/geometry/loft/AutoMovieGeometryConvexSupportLoft.ts:18) is decided by its arguments, the record it is called on and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`isValidControls`, `isValidControls`) was read in full. Method: finite/integer domain comparisons of each control (`tolerance > 0`, optional `minimumDirectionSine` in `(0, 1)`, positive integer plane/cell/vertex caps and nonnegative integer event cap). It holds no constant beyond 0 to 1 of that definition, and no tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in `src/geometry/loft/AutoMovieGeometryLoftWave28.test.ts` for valid controls and refusals on zero tolerance, `Infinity` tolerance, `Infinity` plane cap and boundary `minimumDirectionSine = 1`.

- satisfied: true

# src/geometry/loft/AutoMovieGeometryConvexSupportLoft.ts#AutoMovieGeometryConvexSupportLoft.realize

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`realize`, `isValidControls`, `planSupportLoft64`, `emitSupportLoft64`, `placeSectionSpans`, `atan2Binary64`, `hypotBinary64`, `weldDistance`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `realize` (src/geometry/loft/AutoMovieGeometryConvexSupportLoft.ts:37) is decided solely by the supplied support planes, cubic offset spans, optional frames and work budgets.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`realize`, `isValidControls`, `planSupportLoft64`, `emitSupportLoft64`, `placeSectionSpans`, `atan2Binary64`, `hypotBinary64`, `weldDistance`) was read in full. Method: binary64 half-plane envelope planning and lateral mesh emission over ordered cubic support intervals using Sun `fdlibm` `atan2Binary64`/`hypotBinary64`, Manifold `weldDistance(1)`, angular surrounding check (`gap < pi`), and caller-supplied `maxPlanes`/`maxEvents`/`maxCells`/`maxVertices` budgets. Unbounded directions, invalid controls, non-adjacent spans or exceeded budgets return explicit geometry refusal findings.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in `src/geometry/loft/AutoMovieGeometryLoftWave28.test.ts` across scaled (`0.25`, `4`) level and rotated-frame convex prisms, plus refusal on unbounded half-plane directions.

- satisfied: true
