# src/geometry/solid/AutoMovieGeometrySolidIntersectionTrace.ts#AutoMovieGeometrySolidIntersectionTrace.atlas

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`atlas`, `solidIntersectionTraceAtlas`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `atlas` (src/geometry/solid/AutoMovieGeometrySolidIntersectionTrace.ts:59) is decided by its arguments, the record it is called on and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`atlas`, `solidIntersectionTraceAtlas`) was read in full. Method: an adapter from one surface to a one-face atlas. It holds no constant beyond 0 to 3 of that definition, and no tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in `src/geometry/solid/AutoMovieGeometrySolidTrace.test.ts` across scaled and rotated single surfaces (wrapped into one-face atlases) and pass-through atlases.

- satisfied: true

# src/geometry/solid/AutoMovieGeometrySolidIntersectionTrace.ts#AutoMovieGeometrySolidIntersectionTrace.beyond

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`beyond`, `solidIntersectionTraceBeyond`, `refuseGeometry`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `beyond` (src/geometry/solid/AutoMovieGeometrySolidIntersectionTrace.ts:45) is decided solely by the supplied surface domain interval and parameter `u`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`beyond`, `solidIntersectionTraceBeyond`, `refuseGeometry`) was read in full. Method: closed interval membership check `d[0] <= u <= d[1]` when `surface.domain` is present, returning an explicit geometry refusal finding outside the interval or for `NaN`. Holds no constants beyond tuple indices `0` and `1`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in `src/geometry/solid/AutoMovieGeometrySolidTrace.test.ts` across unrelated scales and rotated surfaces for interior values, out-of-domain values and `NaN`.

- satisfied: true

# src/geometry/solid/AutoMovieGeometrySolidIntersectionTrace.ts#AutoMovieGeometrySolidIntersectionTrace.create

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`create`, `solidIntersectionTraceCreate`, `solidIntersectionTraceAtlas`, `solidIntersectionTraceBeyond`, `solidIntersectionWalkCreate`, `solidTraceLawOf`, `solidTraceSolve*`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `create` (src/geometry/solid/AutoMovieGeometrySolidIntersectionTrace.ts:29) is decided solely by its supplied surfaces, seed, parameter law and limits.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`create`, `solidIntersectionTraceCreate`, `solidIntersectionTraceAtlas`, `solidIntersectionTraceBeyond`, `solidIntersectionWalkCreate`, `solidTraceLawOf`, `solidTraceSolve*`) was read in full. Method: predictor-corrector numerical continuation along the 4-equation surface-surface intersection system `A(s, phi) = B(y, theta)` and parameter law over one `2 pi` turn, with closure check (`10 * tolerance`), domain check, grazing check and minimum sample count (`count >= 8`, diagnostic severity `level: 6`). Every violated premise or budget returns `{ curve: null, diagnostics }`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in `src/geometry/solid/AutoMovieGeometrySolidTrace.test.ts` on perpendicular cylinders across unrelated scales (`0.5`, `2.5`) and rotated 3D axes (including multi-turn `curve.at`), plus refusals on non-periodic part, `NaN` count and `NaN` tolerance.

- satisfied: true
