# src/geometry/surface/AutoMovieGeometryViewOutlineRead.ts#AutoMovieGeometryViewOutlineRead.at

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`at`, `readOutlineStation`, `readOutlinePolynomial`, `applyOutlineStation`, `valueAt`, `engineViewHermite/derivative`, `AutoMovieGeometryNaturalSpline.derivative`, `refuseGeometry`) was read in full. Its transitive `AutoMovieGeometryConstructionRelativeTolerance = 5e-3` is a dimensionless fraction of the parameter's own extent/span, free of subject knowledge. Its names, constants, messages and branches carry no action, body, body part or kind of scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`at`, `readOutlineStation`, `readOutlinePolynomial`, `applyOutlineStation`) was read in full. Method: maps `station` to the outline's source parameter, evaluates the cubic spline or quintic Hermite (`4`/`5`/`6`/`12` derivative coeffs) value and parameter jet, and applies the chain rule (`applyOutlineStation`) to classify regular vs singular/overflowed station jets; refuses non-finite or out-of-domain stations.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/geometry/surface/AutoMovieGeometryViewOutlineRead.test.ts across scales `0.1`, `1`, `10` plus `NaN` station refusal.

- satisfied: true

# src/geometry/surface/AutoMovieGeometryViewOutlineRead.ts#AutoMovieGeometryViewOutlineRead.value

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`value`, `valueAt`, `engineViewParameter/{contains,at}`, `refuseGeometry`) was read in full. Its transitive `AutoMovieGeometryConstructionRelativeTolerance = 5e-3` is a dimensionless fraction of the parameter's own extent/span, free of subject knowledge. Its names, constants, messages and branches carry no action, body, body part or kind of scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`value`, `valueAt`, `engineViewParameter/{contains,at}`) was read in full. Method: validates finite in-domain `station` (`AutoMovieGeometryConstructionRelativeTolerance = 5e-3`), maps to source parameter `x` (`at`), and evaluates the outline scalar (`valueAt`) without derivative allocation; refuses non-finite or out-of-domain stations.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/geometry/surface/AutoMovieGeometryViewOutlineRead.test.ts across scales `0.1`, `1`, `10` plus `NaN` station refusal.

- satisfied: true
