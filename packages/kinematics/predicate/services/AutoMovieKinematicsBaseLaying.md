# src/services/AutoMovieKinematicsBaseLaying.ts#AutoMovieKinematicsBaseLaying.lay

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Compiles declared base motions, coordinate shares, moving-frame roots, and coupled followers (tables, sums, planar loops, crank/swing followers) into piecewise cubic curves per body (`src/internal/least-work/layBases.ts`). Applies the same general passes across unrelated rigs (`EXCAVATOR_RIG`, `FOUR_LEGGED_RIG`, `TWO_LEGGED_RIG`, `HORSE_TROTS_STAGING`, linkages, and follower rigs in `src/services/AutoMovieKinematicsBaseLaying.test.ts`) with no motion-, action-, character-, or rig-specific branches. Runs zero pose solves or contact relations; delegates curve construction and coupling propagation to internal helpers in `src/internal/least-work/`. Earlier checks passed (935/935 Kinematics files, 6,391/6,391 tests) including demand pruning and edit/restore parity.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: reviewed and applied. When `demand` is supplied, `layBases` marks only demanded roots, demanded coordinates, and transitive root-frame dependency owners, returning lazy `skippedPiece` placeholders for unrequested bodies and skipping root-frame dependency ordering for coordinate-only demand (`revising a keyed lift shares unchanged curves and follows an edit and its undo` verifies body 1 curves stay `null` when only body 0 root is demanded; previously passed).
- Direct calculation: reviewed and applied. Evaluates keyed, eased, even, and fastest coordinate paces directly into exact cubic segments, shares comfort weights analytically, and preserves unchanged carried root curves by reference (`alone?.place === way.place && alone.attitude === way.attitude`).
- Solving: reviewed and applied. Solves no contact or inverse-kinematics poses; evaluates closed-form or local algebraic follower laws (tables, linear sums, planar rings) and falls back to keyed cubics with error findings when pace constraints cannot be met.
- Decomposition: reviewed and applied. Orders bodies topologically with a binary min-heap on root-frame dependencies, breaking cycles deterministically with a `conflict` finding and leaving independent bodies uncoupled.
- Bounds: reviewed and applied. Clamps share comfort solutions to coordinate ranges, enforces fastest-pace acceleration/braking limits, and breaks root-frame cycles in one pass without unbounded iteration.
- Simplification: reviewed and applied. Uses typed arrays (`Int32Array`, `Uint8Array`) and an explicit min-heap for deterministic topological ordering, and defers `skippedPiece` coordinate/still array allocation until read; `a keyed base keeps both sides of %i consecutive steps` bounds `incoming` property reads to `[count, 2 * count]`.
- Approximation: reviewed and applied. Damped paces, moving-frame roots, quaternion turns, rings, and table corners are fitted by `fitCurve` (adaptive Hermite bisection bounded to half the staging tolerance with explicit `conflict` refusal on unresolvable spans in `timedWay.ts`); `AutoMovieKinematicsBaseLaying.test.ts` (`a damped base never passes its key and takes up the speed that is there`) directly verifies error `<= staging.staging.tolerance.angle` across 121 samples plus refusal of incompatible damped end rates (`28/28` previously passed).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Prepares curves once before playback and reuses carried root curves directly when no base overrides them, with no global cache or `WeakMap`, while `revise` threads explicit `IEdition` keyed curve reuse across edits. `AutoMovieKinematicsBaseLaying.test.ts` (`revising a keyed lift shares unchanged curves and follows an edit and its undo`) verifies demand pruning, edit invalidation, and exact restore parity against fresh `lay` calls.

- satisfied: true

# src/services/AutoMovieKinematicsBaseLaying.ts#AutoMovieKinematicsBaseLaying.revise

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Compiles declared base motions through `layBases` while passing a `writeKeyed(before?.curves ?? [])` writer so unchanged keyed curve spans can be carried forward from the prior `IEdition` (`src/services/AutoMovieKinematicsBaseLaying.ts`, `src/internal/least-work/writeKeyed.ts`). General across all rigs and bases with no motion-specific branches; delegates all motion compilation to `layBases` and piece-level knot comparison to `knotCurve`. Earlier checks passed (935/935 Kinematics files, 6,391/6,391 tests).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: reviewed and applied. Inherits `demand`-driven body and coordinate skipping from `layBases`, and skips recomputing individual keyed pieces whose adjacent knots and tolerance match the previous edition in `knotCurve` (`revising a keyed lift shares unchanged curves and follows an edit and its undo` asserts exact `row.curve === first.curves[i].curve` identity reuse, edit parity against `lay`, and undo parity against `first`, previously passed).
- Direct calculation: reviewed and applied. Indexes `before.curves` once into a `Map<string, IKeyedCurves.IWay[]>` in `writeKeyed` for O(1) lookup per track visit.
- Solving: reviewed and applied. Runs no pose solver or simulation beyond the local algebraic follower evaluations inside `layBases`.
- Decomposition: reviewed and applied. Tracks reuse per named track and per piece between adjacent knots so an edit to one key invalidates only neighboring pieces that read it.
- Bounds: reviewed and applied. Requires exact complete-knot equality (`knotCurve`) before reusing a previous piece and preserves `unsupported` flags on carried ways.
- Simplification: reviewed and applied. `src/internal/least-work/writeKeyed.ts` skips allocating `earlier` when `before.length === 0` and folds the per-name visit cursor into `{ ways, next }` entries instead of maintaining a separate `visits` map.
- Approximation: reviewed and applied. Inherits the tolerance-bounded cubic fitting and refusal rules of `layBases` (`lay`, verified across 121 samples against `staging.staging.tolerance.angle` plus incompatible damped end-rate refusal in `AutoMovieKinematicsBaseLaying.test.ts` `28/28` previously passed).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Designed specifically for incremental edit reuse without global caches or `WeakMap` by threading an explicit `IEdition` through `writeKeyed` into `layBases`. `revising a keyed lift shares unchanged curves and follows an edit and its undo` verifies exact curve-object identity sharing (`row.curve === first.curves[i].curve`), edit invalidation matching fresh `lay`, and exact undo parity.

- satisfied: true
