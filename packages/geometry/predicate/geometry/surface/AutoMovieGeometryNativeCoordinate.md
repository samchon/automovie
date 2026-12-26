# src/geometry/surface/AutoMovieGeometryNativeCoordinate.ts#AutoMovieGeometryNativeCoordinate.locate

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`locate`, `locateNativeCoordinate`, `point`, `foldRootSearch`, `refuseGeometry`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `locate` (src/geometry/surface/AutoMovieGeometryNativeCoordinate.ts:27) is decided solely by the supplied section extents/shoulders, coordinate index, half sign and target value.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`locate`, `locateNativeCoordinate`, `point`, `foldRootSearch`, `refuseGeometry`) was read in full. Method: bracketed root search (`foldRootSearch`, `64`-iteration binary64 cap down to `Number.MIN_VALUE`) over the monotone `pi`-width half-profile `[lo, lo + pi]`, accepting residuals within `32 * Number.EPSILON * max(1, |target|, |extents|)`. Non-finite targets, out-of-reach targets, degenerate zero-reach halves or excessive residuals return explicit geometry refusal findings.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in `src/geometry/surface/AutoMovieGeometrySurfaceWave28.test.ts` across unrelated scales (`0.25`, `6`), both coordinate components (`0`, `1`) and both half signs (`1`, `-1`), plus refusals on out-of-reach and `NaN` targets.

- satisfied: true
