# src/geometry/curve/AutoMovieGeometryPchip64.ts#AutoMovieGeometryPchip64.fieldSlopes

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`fieldSlopes`, `resolvePchipFieldSlopes`, `readPchipWidths`, `readPchipSecants`, `resolvePchipSlopes`, `resolvePchipEndSlope`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `fieldSlopes` (src/geometry/curve/AutoMovieGeometryPchip64.ts:62) is decided solely by the stations and three-component node rows.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`fieldSlopes`, `resolvePchipFieldSlopes`, `readPchipWidths`, `readPchipSecants`, `resolvePchipSlopes`, `resolvePchipEndSlope`) was read in full. Method: componentwise Fritsch-Butland monotone piecewise cubic Hermite slopes (`src/internal/curve-interpolation/resolvePchipSlopes.ts`, citing Fritsch & Butland 1984 SIAM J. Sci. Stat. Comput. 5(2):300-304). It holds no constant beyond 0 to 3 of that definition and no tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/geometry/curve/AutoMovieGeometryPchip64.test.ts across multi-node 3D rows with nonuniform widths and refusals for non-3-component nodes, non-increasing stations and mismatched row counts.

- satisfied: true

# src/geometry/curve/AutoMovieGeometryPchip64.ts#AutoMovieGeometryPchip64.fromSecants

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`fromSecants`, `resolvePchipSlopes`, `resolvePchipEndSlope`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `fromSecants` (src/geometry/curve/AutoMovieGeometryPchip64.ts:51) is decided solely by the supplied interval widths and secants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`fromSecants`, `resolvePchipSlopes`, `resolvePchipEndSlope`) was read in full. Method: Fritsch-Butland weighted harmonic mean interior slopes and non-overshooting one-sided endpoint slopes (`src/internal/curve-interpolation/resolvePchipSlopes.ts`, citing Fritsch & Butland 1984). It holds no constant beyond 0 to 3 of that definition and no tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/geometry/curve/AutoMovieGeometryPchip64.test.ts across single-interval, nonuniform harmonic-mean and sign-changing cases, plus refusals on empty, nonpositive, `NaN` or infinite widths/secants.

- satisfied: true

# src/geometry/curve/AutoMovieGeometryPchip64.ts#AutoMovieGeometryPchip64.prototype.at

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`at`, `readPchipSplineAt`, `evaluatePchipPowers`, `overflowsBinary64`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `at` (src/geometry/curve/AutoMovieGeometryPchip64.ts:31) is decided by its arguments, the record it is called on and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`at`, `readPchipSplineAt`, `evaluatePchipPowers`, `overflowsBinary64`) was read in full. Method: evaluation of the stored cubic; a coordinate outside the range or an overflow throws. Its numerals above 3 are those of that definition: `6` (src/internal/curve-interpolation/evaluatePchipPowers.ts:13).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/geometry/curve/AutoMovieGeometryPchip64.test.ts across linear and monotone-bump splines at scales `1e-3` to `1e3`, right-interval selection at interior knots with explicit derivatives, and refusals on out-of-range, `NaN` and `Infinity` coordinates.

- satisfied: true

# src/geometry/curve/AutoMovieGeometryPchip64.ts#AutoMovieGeometryPchip64.slopes

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`slopes`, `resolvePchipStationSlopes`, `readPchipWidths`, `readPchipSecants`, `resolvePchipSlopes`, `resolvePchipEndSlope`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `slopes` (src/geometry/curve/AutoMovieGeometryPchip64.ts:40) is decided solely by the stations and values.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`slopes`, `resolvePchipStationSlopes`, `readPchipWidths`, `readPchipSecants`, `resolvePchipSlopes`, `resolvePchipEndSlope`) was read in full. Method: Fritsch-Butland monotone piecewise cubic Hermite slopes (`src/internal/curve-interpolation/resolvePchipSlopes.ts`, citing Fritsch & Butland 1984). It holds no constant beyond 0 to 3 of that definition and no tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/geometry/curve/AutoMovieGeometryPchip64.test.ts across two-point secant, interior extremum flattening, nonuniform widths and refusals for fewer than two stations, non-increasing/`NaN` stations and mismatched lengths.

- satisfied: true
