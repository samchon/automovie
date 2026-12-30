# src/services/AutoMovieKinematicsSurfacePreparing.ts#AutoMovieKinematicsSurfacePreparing.gaps

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Prepares per-solid gap structures (`IGaps`) for every solid site on a resolved rig (`src/internal/surface-touch/listGaps.ts`) by delegating solid preparation to `@automovie/geometry` (`AutoMovieGeometrySurfaceGapOperations.prepareSurfaceGap`). Contains no motion-, action-, character-, or rig-specific branches. Exercised in `src/services/AutoMovieKinematicsSurfacePreparing.test.ts` on cylinder/sphere wheels, unrelated box deck and capsule roller rigs across `[0.05, 20]` scales and tilted orientations, degenerate open mesh/flat hull/terrain admission checks, non-solid point/patch/line link sites (`size === 0`), and terrain solid sites (`at === null`). In earlier testing of `listGaps.ts`, `AutoMovieKinematicsSurfacePreparing.test.ts` passed (overall 934/935 files, 6,380/6,381 tests, with `AutoMovieKinematicsMotionAddition.test.ts:193` as the only failure).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: reviewed and applied. Filters out non-solid sites (point, patch, line) so they stay out of `IGaps` (`siteGaps.size === 0`) and deduplicates solids by `site.surface.solid` via a `prepared` map so multiple sites referencing the same solid prepare it once (`multiple solid sites on the same solid prepare that solid once` in `AutoMovieKinematicsSurfacePreparing.test.ts` verifies 1 vs 4 solid sites on the same solid keep identical `halfExtents` reads with edit/restore parity, previously passed `85/85`).
- Direct calculation: reviewed and applied. Delegates geometric surface gap preparation to `@automovie/geometry` with zero solving or simulation.
- Solving: reviewed and not applicable. Zero solves or simulations run inside `gaps`.
- Decomposition: reviewed and applied. Prepares each unique solid independently and separates gap preparation (`gaps`) from line-casting preparation (`lines`).
- Bounds: reviewed and not applicable. Exact solid indexing delegated to `@automovie/geometry`.
- Simplification: reviewed and applied. Deduplicates repeated solid IDs within a rig via `prepared` map and skips non-solid sites (`AutoMovieKinematicsSurfacePreparing.test.ts` previously passed 7/7 `85/85`).
- Approximation: reviewed and not applicable. Delegates exact or conservative surface-gap data construction to `@automovie/geometry`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Reuses `@automovie/geometry` `AutoMovieGeometrySurfaceGapOperations.prepareSurfaceGap` once per unique solid ID per rig with no global caches or `WeakMap`; `src/services/AutoMovieKinematicsSurfacePreparing.test.ts` verifies identity reuse of held `IGaps` entries (`own.touch.under.body === held[0].gaps().get("tyre")`, `cached.body === gaps.get("slope")`) across repeated poses and exact parity with uncached `pairSurfaces`, `meetRound`, and `prepareTouchSide`. In earlier testing of `listGaps.ts`, `AutoMovieKinematicsSurfacePreparing.test.ts` passed (overall 934/935 files, 6,380/6,381 tests, with `AutoMovieKinematicsMotionAddition.test.ts:193` as the only failure).

- satisfied: true

# src/services/AutoMovieKinematicsSurfacePreparing.ts#AutoMovieKinematicsSurfacePreparing.ISurfaces.gaps

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Interface method on `AutoMovieKinematicsSurfacePreparing.ISurfaces` returning the prepared gap table (`IGaps`) for one body on demand so surface-touch callers can reuse prepared solids without coupling to cache storage (`src/services/AutoMovieKinematicsSurfacePreparing.ts`). Contains no motion-, action-, character-, or rig-specific branches. Exercised through `bindSurfaces` and `AutoMovieKinematicsSurfacePreparing.test.ts` (`two surfaces that touch take the held solids, and are read as without them`, `lines skips empty-solid rigs and ISurfaces thunks prepare once across repeated queries`; previously passed `8/8`, with 935/935 files and 6,391/6,391 tests passing across Kinematics).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: reviewed and applied. Thunk interface allows implementations (such as `bindSurfaces`) to defer `AutoMovieKinematicsSurfacePreparing.gaps(rig)` until a touch or clearance query actually reads a body's solids while leaving `ISurfaces.lines` untouched (`gapBuilds === 1`, `lineBuilds === 0` in `AutoMovieKinematicsSurfacePreparing.test.ts`, previously passed `8/8`).
- Direct calculation: reviewed and not applicable. Interface callback returning prepared `IGaps`.
- Solving: reviewed and not applicable. Zero solves or simulations belong in `ISurfaces.gaps`.
- Decomposition: reviewed and applied. Decouples per-body solid gap preparation from line preparation (`ISurfaces.lines`) so callers needing only gaps never pay for line structures.
- Bounds: reviewed and not applicable. Interface accessor.
- Simplification: reviewed and applied. Zero-argument thunk avoids threading rig/cache parameters through every touch helper.
- Approximation: reviewed and not applicable. Exact interface accessor to prepared `IGaps`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Passes per-staging prepared solid handles explicitly into surface-touch and rolling readers without global caches or `WeakMap`, requiring zero playback solves; `AutoMovieKinematicsSurfacePreparing.test.ts` verifies `gapBuilds === 1` and exact identity reuse (`firstTouch.body === secondTouch.body`) across repeated touch queries (previously passed `8/8`).

- satisfied: true

# src/services/AutoMovieKinematicsSurfacePreparing.ts#AutoMovieKinematicsSurfacePreparing.ISurfaces.lines

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Interface method on `AutoMovieKinematicsSurfacePreparing.ISurfaces` returning the prepared line-casting solids (`ILines`) for one body on demand (`src/services/AutoMovieKinematicsSurfacePreparing.ts`). Contains no motion-, action-, character-, or rig-specific branches. Exercised in `AutoMovieKinematicsSurfacePreparing.test.ts` (`a line that is laid onto a body is met by the held solids as without them` and `lines skips empty-solid rigs and ISurfaces thunks prepare once across repeated queries`; previously passed `8/8`, with 935/935 files and 6,391/6,391 tests passing across Kinematics).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: reviewed and applied. Defers `AutoMovieKinematicsSurfacePreparing.lines(rig)` until a line-casting query actually asks for a body's line solids (`asked === 1` and `lineBuilds === 1` across repeated casts in `AutoMovieKinematicsSurfacePreparing.test.ts`, previously passed `8/8`).
- Direct calculation: reviewed and not applicable. Interface callback returning prepared `ILines`.
- Solving: reviewed and not applicable. Zero solves or simulations belong in `ISurfaces.lines`.
- Decomposition: reviewed and applied. Decouples line-casting solid preparation from gap preparation (`ISurfaces.gaps`).
- Bounds: reviewed and not applicable. Interface accessor.
- Simplification: reviewed and applied. Zero-argument thunk keeps line-casting readers independent of cache ownership.
- Approximation: reviewed and not applicable. Exact interface accessor to prepared `ILines`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Threads per-staging prepared line solids explicitly into frame/line readers without global caches or `WeakMap`, requiring zero playback solves; `AutoMovieKinematicsSurfacePreparing.test.ts` verifies `lineBuilds === 1` and exact output parity across repeated projections (previously passed `8/8`).

- satisfied: true

# src/services/AutoMovieKinematicsSurfacePreparing.ts#AutoMovieKinematicsSurfacePreparing.lines

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Prepares per-solid line-casting structures (`ILines`) for a resolved rig (`src/internal/frame-reading/listLines.ts`) by delegating each solid to `@automovie/geometry` (`AutoMovieGeometrySurfaceLineOperations.prepareSurfaceLine`). Contains no motion-, action-, character-, or rig-specific branches. Exercised in `src/services/AutoMovieKinematicsSurfacePreparing.test.ts` across cylinder/sphere wheels, box/capsule rigs at `[0.05, 20]` scales and tilted orientations, degenerate solids, and empty-solid rigs (previously passed `8/8`, with 935/935 files and 6,391/6,391 tests passing across Kinematics).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: reviewed and applied. Prepares line structures only for solids present in `rig.solids` and returns an empty list immediately for rigs with no solids (`AutoMovieKinematicsSurfacePreparing.test.ts` verifies `lines(emptyRig)` returns `[]` and degenerate mended rigs return `0` lines, previously passed `8/8`).
- Direct calculation: reviewed and applied. Delegates geometric line-acceleration construction to `@automovie/geometry` with zero solving or simulation.
- Solving: reviewed and not applicable. Zero solves or simulations run inside `lines`.
- Decomposition: reviewed and applied. Prepares each solid independently and keeps line preparation separate from gap preparation (`gaps`).
- Bounds: reviewed and not applicable. Exact solid preparation delegated to `@automovie/geometry`.
- Simplification: reviewed and applied. `src/internal/frame-reading/listLines.ts` accumulates non-null prepared entries in one plain loop without per-solid `flatMap` wrapper arrays (`AutoMovieKinematicsSurfacePreparing.test.ts` previously passed `8/8`).
- Approximation: reviewed and not applicable. Exact delegation to `@automovie/geometry`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Reuses `@automovie/geometry` `AutoMovieGeometrySurfaceLineOperations.prepareSurfaceLine` in a plain loop with no global caches or `WeakMap`, requiring zero playback solves; `AutoMovieKinematicsSurfacePreparing.test.ts` (`8/8` previously passed) verifies single-build reuse through `ISurfaces.lines` and exact parity with uncached preparation.

- satisfied: true
