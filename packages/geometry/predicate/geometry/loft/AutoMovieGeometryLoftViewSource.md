# src/geometry/loft/AutoMovieGeometryLoftViewSource.ts#AutoMovieGeometryLoftViewSource.create

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`create`, `curve`, `group`, `readViewOutlineError`, `AutoMovieGeometryViewHermite.create`, `AutoMovieGeometryConstructionRelativeTolerance`) was read in full. `AutoMovieGeometryConstructionRelativeTolerance` carries only a pure dimensionless relative tolerance (`5e-3`); no declaration in the closure carries any action, body, body part or scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`create`, `curve`, `group`, `readViewOutlineError`, `AutoMovieGeometryViewHermite.create`) was read in full. Method: validates finite strictly increasing station bounds, prepares the 4 signed extent outlines and direct shoulder/top fullness outlines (with pole end coordinates and 4-quarter split list check), returning `null` for `girth` fullness or structured outline error findings when any outline or station premise fails.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in `src/geometry/loft/AutoMovieGeometryLoftWave28.test.ts` across unrelated scales (`0.5`, `3`) for direct shoulder fullness, `null` for girth fullness, and refusal on `NaN` station bounds.

- satisfied: true
