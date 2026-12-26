# src/geometry/curve/AutoMovieGeometryPchip64.ts#AutoMovieGeometryPchip64.fieldSlopes

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`fieldSlopes`, `resolvePchipFieldSlopes`, `readPchipWidths`, `readPchipSecants`, `resolvePchipSlopes`, `resolvePchipEndSlope`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `fieldSlopes` (src/geometry/curve/AutoMovieGeometryPchip64.ts:62) is decided solely by the stations and three-component node rows.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

Each of the three components of a node uses the same Fritsch–Butland interpolation as `slopes`. The component shares the station widths with all other nodes. Large finite widths can overflow the common weights. Establish the usable range and preserve a constant component slope through the shared calculation.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

The [public field case](https://github.com/samchon/automovie/blob/17f190b845e61e249ac2259ad3527a9a24c0ad7d/packages/geometry/src/geometry/curve/AutoMovieGeometryPchip64.test.ts#L74-L108) compares two nodes on three axes to scalar slopes at four unevenly spaced stations. The [invalid field](https://github.com/samchon/automovie/blob/17f190b845e61e249ac2259ad3527a9a24c0ad7d/packages/geometry/src/geometry/curve/AutoMovieGeometryPchip64.test.ts#L142-L147) has two components per node. Exercise non-increasing stations and mismatched row counts through `fieldSlopes` itself and check a linear field independently at extreme widths.

- satisfied: false

# src/geometry/curve/AutoMovieGeometryPchip64.ts#AutoMovieGeometryPchip64.fromSecants

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`fromSecants`, `resolvePchipSlopes`, `resolvePchipEndSlope`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `fromSecants` (src/geometry/curve/AutoMovieGeometryPchip64.ts:51) is decided solely by the supplied interval widths and secants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

Fritsch–Butland interpolation uses a weighted harmonic mean for adjacent nonzero secants of the same sign. The [finite-width contract](https://github.com/samchon/automovie/blob/17f190b845e61e249ac2259ad3527a9a24c0ad7d/packages/geometry/src/geometry/curve/AutoMovieGeometryPchip64.ts#L47-L56) admits two widths of `Number.MAX_VALUE` and two unit secants. Both weights overflow, so the interior quotient is infinity divided by infinity. Scale the widths before forming weights and endpoint estimates to preserve the unit slope.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

The [direct secant examples](https://github.com/samchon/automovie/blob/17f190b845e61e249ac2259ad3527a9a24c0ad7d/packages/geometry/src/geometry/curve/AutoMovieGeometryPchip64.test.ts#L59-L72) cover one interval and two positive secants on unequal widths. The sign change is tested through `slopes`. The [failure cases](https://github.com/samchon/automovie/blob/17f190b845e61e249ac2259ad3527a9a24c0ad7d/packages/geometry/src/geometry/curve/AutoMovieGeometryPchip64.test.ts#L128-L141) use empty arrays, a NaN width and an infinite secant. Check sign changes, nonpositive and infinite widths, mismatched lengths and the constant slope at extreme finite widths directly.

- satisfied: false

# src/geometry/curve/AutoMovieGeometryPchip64.ts#AutoMovieGeometryPchip64.prototype.at

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`at`, `readPchipSplineAt`, `evaluatePchipPowers`, `overflowsBinary64`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `at` (src/geometry/curve/AutoMovieGeometryPchip64.ts:31) is decided by its arguments, the record it is called on and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The [scalar evaluator](https://github.com/samchon/automovie/blob/17f190b845e61e249ac2259ad3527a9a24c0ad7d/packages/geometry/src/geometry/curve/AutoMovieGeometryPchip64.ts#L7-L33) advances on equality at each interior knot and uses the last interval at the final knot. Horner evaluation uses the offset from the interval start. Differentiating the cubic gives factors three and two and a slope in value units per coordinate unit. A coordinate outside the closed domain or an infinite evaluation throws.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

The [public spline case](https://github.com/samchon/automovie/blob/17f190b845e61e249ac2259ad3527a9a24c0ad7d/packages/geometry/src/geometry/curve/AutoMovieGeometryPchip64.test.ts#L7-L57) covers linear and plateau data at three scales and rejects extrapolation, NaN and positive infinity. At the explicit knot `x = 1`, both adjacent cubics give value 1 and derivative 2. Check right-interval selection with a knot whose left evaluation rounds differently from the stored right value.

- satisfied: false

# src/geometry/curve/AutoMovieGeometryPchip64.ts#AutoMovieGeometryPchip64.slopes

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`slopes`, `resolvePchipStationSlopes`, `readPchipWidths`, `readPchipSecants`, `resolvePchipSlopes`, `resolvePchipEndSlope`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `slopes` (src/geometry/curve/AutoMovieGeometryPchip64.ts:40) is decided solely by the stations and values.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The [station calculation](https://github.com/samchon/automovie/blob/17f190b845e61e249ac2259ad3527a9a24c0ad7d/packages/geometry/src/geometry/curve/AutoMovieGeometryPchip64.ts#L35-L45) takes adjacent differences and secants before the Fritsch–Butland step. With both stations and values equal to `[-M, 0, M]` for `M = Number.MAX_VALUE`, both widths and unit secants are representable. The weights still overflow. Resolve the scaling in the common slope calculation.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

The [public slope cases](https://github.com/samchon/automovie/blob/17f190b845e61e249ac2259ad3527a9a24c0ad7d/packages/geometry/src/geometry/curve/AutoMovieGeometryPchip64.test.ts#L59-L127) check the two-point secant, a local maximum, too few stations, repeated or NaN stations and a missing value. The field comparison uses `slopes` as its expected result. Check the scalar answer independently on uneven intervals and on the extreme linear data above.

- satisfied: false
