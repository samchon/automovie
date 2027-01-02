# src/services/AutoMovieKinematicsMovementJoining.ts#AutoMovieKinematicsMovementJoining.cutCurve

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`cutCurve` delegates to `curve-writing/cutCurve` (`src/internal/curve-writing/cutCurve.ts`), taking a curve interval while preserving its piece coefficients exactly and unrolling repeats first. It is a generic curve utility using Geometry cubic operations and performs no mass, gravity, equilibrium or simulation work.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: It handles only the requested curve interval; a fully covered curve returns unchanged without copying, and no physics work occurs.
- Direct calculation: Coefficients are sliced from existing pieces and restarted with `restartCubicPiece`; outside intervals evaluate one endpoint value.
- Solving: No coordinate or target is solved.
- Decomposition: Pieces are located by binary search (`locateCurvePiece`) and only the overlapping piece range is copied.
- Bounds: Endpoints `Infinity` cut nothing on that side; an empty overlap returns a constant stand curve over the requested interval.
- Simplification: Full-cover returns original curve identity; only required coefficients/times are allocated.
- Approximation: Exact piecewise cubic preservation with no fitting error.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`cutCurve` is stateless and retains no cache; its output preserves values and lets later folds reuse unchanged pieces by identity.

- satisfied: true

# src/services/AutoMovieKinematicsMovementJoining.ts#AutoMovieKinematicsMovementJoining.cut

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`cut` delegates to `cutPieces` (`src/internal/piece-joining/cutPieces.ts`), which cuts each coordinate/place/attitude curve and parted entry to an interval and updates still values. It is a generic movement utility using Geometry cubic reads with no gravity, mass, equilibrium or simulation calculation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: A piece already inside the interval returns unchanged; outside/empty parts avoid curve cuts (`start === end` keeps curve), and no excluded physics work runs.
- Direct calculation: Curves are cut directly with `cutCurve`; still values are read directly at the cut side through `readStagedCurve`.
- Solving: No coordinate or target is solved.
- Decomposition: Place, attitude, coordinates and parted links are cut independently, preserving body/rig order.
- Bounds: Still values preserve signed zero and right-side polynomial at `start`; no tolerance changes.
- Simplification: Full-cover returns the original object; null/empty curves are not rewritten; parted uses `cutParted`.
- Approximation: Exact polynomial cutting, no interpolation added.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`cut` is stateless and reuses `cutCurve`/`cutParted`; it retains no caches and returns unchanged entries where possible for downstream identity reuse.

- satisfied: true

# src/services/AutoMovieKinematicsMovementJoining.ts#AutoMovieKinematicsMovementJoining.follow

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`follow` delegates to `followPieces` (`src/internal/piece-joining/followPieces.ts`), chaining two consecutive pieces of one body/holder through `chainCurves`, `coverTime` and `standCurve`. It is a generic curve-joining utility with no mass, gravity, equilibrium or simulation work.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: Only the front/behind intervals are joined; a coordinate with no curves and equal still values remains null, and no physics work runs.
- Direct calculation: Both curves are covered to their intervals and chained directly with `chainCurves`; missing side uses the seam value.
- Solving: No coordinate or target is solved.
- Decomposition: Place, attitude, scalar coordinates and parted entries are chained separately in coordinate order.
- Bounds: Seam values use left/right curve reads at the join second; no tolerance is altered.
- Simplification: Unchanged still scalar coordinates stay null; single gaps use one constant seam curve instead of a cubic.
- Approximation: Exact curve joining; only value/rate continuity at the seam is guaranteed by construction without extra fitting.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`follow` is stateless and reuses `chainCurves`/`coverTime`/`standCurve`; it holds no state and lets later folds share unchanged pieces.

- satisfied: true

# src/services/AutoMovieKinematicsMovementJoining.ts#AutoMovieKinematicsMovementJoining.isSameFrame

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`isSameFrame` delegates to `sameContent` (`src/internal/frame-reading/sameContent.ts`), comparing frame rules structurally by content rather than object identity. It is a generic frame utility with no mass, gravity, equilibrium or simulation calculation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: It structurally compares only the two supplied frames; no body/span/physics work.
- Direct calculation: Structural field comparison is performed directly by `sameContent`.
- Solving: No solve or simulation.
- Decomposition: Recursively compares derived frame rules, bodies and nested frames.
- Bounds: Exact equality of fields, including numeric exactness in `sameContent`; no tolerance.
- Simplification: Avoids serializing frames to text; traverses fields directly.
- Approximation: No approximation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`isSameFrame` is stateless and allows callers to deduplicate frame resolution/work without hidden state.

- satisfied: true

# src/services/AutoMovieKinematicsMovementJoining.ts#AutoMovieKinematicsMovementJoining.layRuns

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`layRuns` delegates to `piece-joining/layRuns` (`src/internal/piece-joining/layRuns.ts`), overlaying run pieces on a movement on their intervals and tracking parted links. It is a generic geometric overlay/curve utility with no mass, gravity, equilibrium or simulation calculation (run pieces are supplied by the caller).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: A movement with no run pieces returns unchanged; only body intervals with active overlays are cut, and zero physics work runs.
- Direct calculation: Active pieces are cut/covered directly onto the base using `cutPieces`/`coverAll`; no curves are solved.
- Solving: No coordinate or target is solved.
- Decomposition: Pieces are grouped by body (`groupPieces`), overlays indexed by priority, and boundaries built from interval endpoints (`secondsWithin`).
- Bounds: `parted` chains preserve first-part time and drop expired entries; interval bounds are exact supplied seconds.
- Simplification: `coverAll` applies all active runs over one base allocation; unchanged bodies are returned untouched when no overlay applies.
- Approximation: Exact curve replacement over overlay intervals; no fitting added.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`layRuns` is a single-pass overlay with local indexes and keeps no cache; repeated calls on the same pieces/runs produce the same pieces.

- satisfied: true
