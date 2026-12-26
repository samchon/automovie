# src/geometry/curve/AutoMovieGeometryIllinois.ts#AutoMovieGeometryIllinois.root

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`root`, `findIllinoisRoot`, `searchIllinoisRoot`, `foldRootSearch`, `refuseRootSearch`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `root` (src/geometry/curve/AutoMovieGeometryIllinois.ts:28) is decided by its arguments and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`root`, `findIllinoisRoot`, `searchIllinoisRoot`, `foldRootSearch`, `refuseRootSearch`) was read in full. Method: Illinois modified regula falsi (Dowell and Jarratt, *A modified regula falsi method for computing the root of an equation*, BIT 11, 1971), halving the retained endpoint value by `0.5` whenever the same side stays across consecutive steps and falling back to midpoint `(lo + hi) * 0.5` when secant interpolation loses denominator precision. Returns `null` on same-sign brackets or non-finite inputs, or the last estimate when `iterations` steps finish without reaching `|f(x)| <= tolerance`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

src/geometry/curve/AutoMovieGeometryIllinois.test.ts, 'finds roots across scales and reports bracket, evaluation and limit refusals', calls `root` through the public namespace across scales `1e-2`, `1`, `1e2`, reversed brackets, exact endpoint roots, same-sign `null` refusal, and iteration-limit last-estimate return.

- satisfied: true

# src/geometry/curve/AutoMovieGeometryIllinois.ts#AutoMovieGeometryIllinois.search

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`search`, `searchIllinoisRoot`, `foldRootSearch`, `refuseRootSearch`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `search` (src/geometry/curve/AutoMovieGeometryIllinois.ts:52) is decided by its arguments and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`search`, `searchIllinoisRoot`, `foldRootSearch`, `refuseRootSearch`) was read in full. Method: Illinois modified regula falsi (Dowell and Jarratt, BIT 11, 1971) over partial functions `f(x): number | null`, halving retained endpoint residuals by `0.5` and using midpoint fallback on degenerate secants. Explicit limit/failure results: `bracket` refusal when endpoint values do not bracket a sign change, `evaluation` refusal naming the first argument where `f` returns `null` or non-finite, and `limit` refusal carrying the last estimate and remaining bracket after `iterations` steps.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

src/geometry/curve/AutoMovieGeometryIllinois.test.ts, 'finds roots across scales and reports bracket, evaluation and limit refusals', calls `search` through the public namespace across scales `1e-2`, `1`, `1e2` and exercises `found`, `bracket`, `evaluation`, and `limit` outcomes.

- satisfied: true
