# src/geometry/surface/AutoMovieGeometryViewParallelAxis.ts#AutoMovieGeometryViewParallelAxis.create

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`create`, `AutoMovieGeometryViewOutline.create`, `AutoMovieGeometryViewOutlineRead.{value,at}`, `AutoMovieGeometryViewParameter.transferJet`, `AutoMovieGeometryViewAxisJet.fixed`, `hypotBinary64`, `refuseGeometry`) was read in full. Its transitive `AutoMovieGeometryConstructionRelativeTolerance = 5e-3` is a dimensionless fraction of the parameter's own extent/span, free of subject knowledge. Its names, constants, messages and branches carry no action, body, body part or kind of scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`create`, `AutoMovieGeometryViewOutline.create`, `AutoMovieGeometryViewParameter.transferJet`, `hypotBinary64`) was read in full. Method: validates finite unit perpendicular chart directions `(u, v)` within `64 * Number.EPSILON`, prepares three scalar origin coordinate outlines `(x, y, z)`, and transfers coordinate jets into any requested parameter via `transferJet`; refuses non-unit, non-perpendicular or non-finite directions.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/geometry/surface/AutoMovieGeometryViewOutlineRead.test.ts across scales `0.1`, `1`, `10` plus non-unit and `NaN` direction refusals.

- satisfied: true

# src/geometry/surface/AutoMovieGeometryViewParallelAxis.ts#AutoMovieGeometryViewParallelAxis.from

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`from`, `copy`, `create`, `AutoMovieGeometryViewOutline.scale`) was read in full. Its transitive `AutoMovieGeometryConstructionRelativeTolerance = 5e-3` is a dimensionless fraction of the parameter's own extent/span, free of subject knowledge. Its names, constants, messages and branches carry no action, body, body part or kind of scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`from`, `copy`, `create`, `AutoMovieGeometryViewOutline.scale`) was read in full. Method: defensively copies the metre-unit declaration, converts `(x, y, z)` outlines from metres to kernel millimetres via exact factor `1000`, builds the parallel axis via `create`, and retains the original declaration for serialization (`source`).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/geometry/surface/AutoMovieGeometryViewOutlineRead.test.ts across scales `0.1`, `1`, `10`.

- satisfied: true

# src/geometry/surface/AutoMovieGeometryViewParallelAxis.ts#AutoMovieGeometryViewParallelAxis.source

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`source`, `copy`, `AutoMovieGeometryViewOutline.scale`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `source` (src/geometry/surface/AutoMovieGeometryViewParallelAxis.ts:40) is decided by its arguments and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`source`, `copy`, `AutoMovieGeometryViewOutline.scale`) was read in full. Method: defensive deep copy of a parallel axis declaration (`source.ts`, `copy.ts`) scaling by `1`, returning `null` when `axis.parallel === undefined`. Holds no constants above 1 and no tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

src/geometry/surface/AutoMovieGeometryViewAxisJet.test.ts, 'builds fixed frame jets, reparameterizes by coordinate and copies parallel axis declarations across scales', calls `source` through the public namespace, verifying defensive copy isolation and `null` when `parallel` is absent.

- satisfied: true
