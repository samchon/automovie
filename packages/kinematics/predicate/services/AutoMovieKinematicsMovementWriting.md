# src/services/AutoMovieKinematicsMovementWriting.ts#AutoMovieKinematicsMovementWriting.write

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`write` delegates to `writeMovement` (`src/internal/piece-joining/writeMovement.ts`) -> `assembleMovement` (`src/internal/piece-joining/assembleMovement.ts`), assembling a timed kinematic movement into a draft or final `IAutoMovieStagedMotion`. `writeMovement` removes `eventsOfImpacts` (`strike-resolving`) and passes no impact synthesis callback into `assembleMovement`, operating purely on compiled kinematic curves, placements, relations, and authored events across arbitrary rigs and actions with zero gravity, mass, equilibrium, or impact-impulse calculation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: Writes only supplied pieces, placements, relations, and authored events once, with zero mass, gravity, equilibrium, impact-impulse, or loose-simulation work.
- Direct calculation: Curves, placements, relations, and events are assembled directly by `assembleMovement` and `writeStagedMotion` from compiled pieces and starts.
- Solving: No pose is solved, with zero dynamics starts, zero physics fallbacks, and zero weighing.
- Decomposition: Separates curves, body placements, holder orders, relations, and instants per body cleanly.
- Bounds: Structural and continuity findings are preserved without relaxing tolerances.
- Simplification: Curves are written once per body and equal passes are shared without synthesizing impact events.
- Approximation: Written curves reproduce the compiled cubic pieces directly with no additional fitting or smoothing.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`write` is completely stateless per call, builds the draft or final named motion once from supplied pieces without retaining any cache across calls, and agrees identically on repeated invocations.

- satisfied: true

# src/services/AutoMovieKinematicsMovementWriting.ts#AutoMovieKinematicsMovementWriting.stand

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`stand` delegates to `standPieces` (`src/internal/piece-joining/standPieces.ts`), which places each existing body at its declared start (or origin) for its life through `placeStarts`/`standParted`. It is a generic still-pose builder using Interface and Geometry frame placement with no mass, gravity, equilibrium, or simulation work.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: Bodies with `from === to` are skipped; only existing bodies get standing pieces, and no excluded physics work runs.
- Direct calculation: Start places and values are read directly by `placeStarts`; `standAtOrigin` provides the origin fallback; curves are constant pieces.
- Solving: No coordinate or target is solved.
- Decomposition: Each body is handled independently via `staging.bodies.flatMap`, with `standParted` handling parted links.
- Bounds: Start findings are relayed through `passes.tell`; no tolerance is applied or changed.
- Simplification: Constant `standCurve` pieces avoid cubic coefficients; one start lookup per body.
- Approximation: Exact constant placement at the declared start, no interpolation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`stand` prepares starts once per call and retains no state; callers reuse the returned still pieces for fallback motions without re-solving.

- satisfied: true

# src/services/AutoMovieKinematicsMovementWriting.ts#AutoMovieKinematicsMovementWriting.measureStruts

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`measureStruts` delegates to `piece-joining/measureStruts` (`src/internal/piece-joining/measureStruts.ts`), which verifies non-stretchable explicit `influence` tie lengths purely from compiled kinematic curves and frames (`writeSize`, `frameMotion`, `findStrutOpen`). Loose-simulation exclusion (`followLoose`, `listMatter`, `timed.requests`, `movement.runs`) has been removed from `measureStruts.ts`, so every active tie is verified purely geometrically across its full lifetime with zero dynamics simulation, gravity, mass, or equilibrium work.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: Unread ties and non-tie statements are skipped immediately, and only ties with valid life intervals and stated lengths are checked, with zero loose-simulation or excluded physics work.
- Direct calculation: Frame positions and tie lengths are evaluated directly by `writeSize` and `frameMotion` at moments, curve bends, and picture seconds.
- Solving: No pose is solved, with zero dynamics starts, zero physics fallbacks, and zero weighing.
- Decomposition: Ties are checked independently per tie statement, grouping body bends via `groupPieces` and `bodiesOfFrame`.
- Bounds: Excess length is measured against `staging.staging.tolerance.distance`, and `findStrutOpen` proves intervals between readings or reports remaining gaps as `undecided` without relaxing tolerances.
- Simplification: `groups` and lazy `written` draft motion (`loose: []`) are built at most once per call and shared across ties.
- Approximation: Pointwise readings are exact on the compiled curves, and `findStrutOpen` conservatively bounds intervals between readings or reports `undecided`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`measureStruts` keeps all local indexes (`groups`, optional `written` draft) strictly within one call, retains no module-level cache, and evaluates purely from the prepared curves without simulation state.

- satisfied: true
