# src/geometry/curve/AutoMovieGeometryViewCurves.ts#AutoMovieGeometryViewCurves.at

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`at`, `engineViewOutlineRead/at`, `mapGeometryFailureReason`, `refuseGeometry`) was read in full. Its transitive `AutoMovieGeometryConstructionRelativeTolerance = 5e-3` is a dimensionless fraction of the parameter's own extent/span, free of subject knowledge. Its names, constants, messages and branches carry no action, body, body part or kind of scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`at`, `engineViewOutlineRead/at`) was read in full. Method: evaluates the prepared edge outline (`engineViewOutlineRead/at`, quintic Hermite derivative coeffs `4`/`5`/`6`/`12`) and places `frame.origin + scalar.value * frame[direction]` in the supplied axis frame, returning structured `refuseGeometry` for missing outline or axis failures.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/geometry/curve/AutoMovieGeometryViewCurves.test.ts across scales `0.1`, `1`, `10` plus missing-outline refusal.

- satisfied: true

# src/geometry/curve/AutoMovieGeometryViewCurves.ts#AutoMovieGeometryViewCurves.create

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`create`, `engineViewOutline/create`) was read in full. Its transitive `AutoMovieGeometryConstructionRelativeTolerance = 5e-3` is a dimensionless fraction of the parameter's own extent/span, free of subject knowledge. Its names, constants, messages and branches carry no action, body, body part or kind of scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`create`, `engineViewOutline/create`) was read in full. Method: prepares the four signed view edges (`front`/`side`, `positive`/`negative`) independently via `engineViewOutline/create` (`AutoMovieGeometryConstructionRelativeTolerance = 5e-3`, quintic coeffs `5`/`6`/`20`), collecting diagnostics for unplaced poles or malformed outlines while retaining valid edges.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/geometry/curve/AutoMovieGeometryViewCurves.test.ts across scales `0.1`, `1`, `10` plus unplaced-pole diagnostic.

- satisfied: true
