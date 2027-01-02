# src/services/AutoMovieKinematicsMotionFolding.ts#AutoMovieKinematicsMotionFolding.fold

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`fold` delegates to `foldMotion` (`src/internal/least-work/foldMotion.ts`), which sums corrections into movement curves, folds equal cubics, shares knots and applies demand filtering. It is rig-, action- and body-agnostic, uses only Geometry cubic operations, and performs no gravity, mass, equilibrium or simulation calculation; demand filtering only affects which curves are kept.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: A coordinate no demand names at any time loses its curve and keeps its still value; an unread body performs no correction math, and no excluded physics runs.
- Direct calculation: Curve sums and drops are computed directly by `correctCurves`, `foldCurve` and `standCurve`; the sum of two cubics on the same knots is exact.
- Solving: No coordinate or target is solved; no dynamics simulation or physics fallback exists.
- Decomposition: Each body's corrections are grouped by overlap in `indexBodies`/`indexOverlays` and folded independently; curves share knots through `shareKnots`.
- Bounds: Joining equal numbers is exact; damaged attitude renormalization is bounded by the supplied angular tolerance and `projectionWarning` reports when it could exceed it.
- Simplification: Equal cubics, constant pieces, repeated passes and shared knot grids are merged (`repeatCurve`, `foldCurve`, `shareKnots`), with keyed curves kept once in the last fold.
- Approximation: Only damaged quaternion projection may approximate, reported against the angular tolerance; all other curve operations are exact polynomial sums.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`fold` processes the supplied pieces/corrections once and returns new pieces; no global cache is kept. The optional `replay` carries caller-owned comparisons from a previous edition, and reuse is guarded by `meetsCorrection`/identity checks so changed curves are refolded. Unchanged pieces keep identity for downstream reuse.

- satisfied: true
