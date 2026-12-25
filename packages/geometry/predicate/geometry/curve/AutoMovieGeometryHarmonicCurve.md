# src/geometry/curve/AutoMovieGeometryHarmonicCurve.ts#AutoMovieGeometryHarmonicCurve.evaluate

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`evaluate`, `evaluateHarmonicCurve`, `harmonicWidth`, `cosBinary64`, `sinBinary64` and their `binary64Operations` helpers) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `evaluate` (src/geometry/curve/AutoMovieGeometryHarmonicCurve.ts:43) is decided by its arguments and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`evaluate`, `evaluateHarmonicCurve`, `harmonicWidth`, `cosBinary64`, `sinBinary64`) was read in full. Method: direct truncated Fourier series evaluation `a0 + sum_{k=1..K} (a_k cos(k t) + b_k sin(k t))` and its termwise phase derivative `sum k (b_k cos(k t) - a_k sin(k t))` using V8/fdlibm `cosBinary64`/`sinBinary64`. Holds no constants beyond the definition and fdlibm Payne–Hanek angle-reduction constants; there is no tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

src/geometry/curve/AutoMovieGeometryHarmonicCurve.test.ts, 'computes harmonic width, projects uniform samples and evaluates positions and derivatives across scales', calls `evaluate` through the public namespace across scales `1e-2`, `1`, `1e2` and verifies positions and derivatives against finite differences.

- satisfied: true

# src/geometry/curve/AutoMovieGeometryHarmonicCurve.ts#AutoMovieGeometryHarmonicCurve.project

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`project`, `projectHarmonicCurve`, `harmonicWidth`, `cosBinary64`, `sinBinary64` and their `binary64Operations` helpers) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `project` (src/geometry/curve/AutoMovieGeometryHarmonicCurve.ts:63) is decided by its arguments and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`project`, `projectHarmonicCurve`, `harmonicWidth`, `cosBinary64`, `sinBinary64`) was read in full. Method: orthogonal discrete Fourier least-squares projection over `n` uniform phases `2pi i / n` (`1/n` DC weight, `2/n` harmonic weights; Burden & Faires *Numerical Analysis*), using V8/fdlibm `cosBinary64`/`sinBinary64`. Throws `Error` when `order` is negative, non-integer, or `NaN`, or when `n <= 2 * order`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

src/geometry/curve/AutoMovieGeometryHarmonicCurve.test.ts, 'computes harmonic width, projects uniform samples and evaluates positions and derivatives across scales', calls `project` through the public namespace across scales `1e-2`, `1`, `1e2`, verifies exact round-trip recovery, and verifies thrown refusal on insufficient samples and invalid/`NaN` order.

- satisfied: true

# src/geometry/curve/AutoMovieGeometryHarmonicCurve.ts#AutoMovieGeometryHarmonicCurve.width

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`width`, `harmonicWidth`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `width` (src/geometry/curve/AutoMovieGeometryHarmonicCurve.ts:31) is decided by its arguments, the record it is called on and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`width`, `harmonicWidth`) was read in full. Method: the term count 2N+1 of a Fourier series of order N. It holds no constant beyond 0 to 3 of that definition, and no tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

src/geometry/curve/AutoMovieGeometryHarmonicCurve.test.ts, 'computes harmonic width, projects uniform samples and evaluates positions and derivatives across scales', calls `width` through the public namespace across orders `0`, `1`, `2`, `4`.

- satisfied: true
