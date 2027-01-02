# src/services/AutoMovieKinematicsSurfacePreparing.ts#AutoMovieKinematicsSurfacePreparing.ISurfaces.gaps

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`ISurfaces.gaps` is an optional caller-held preparation callback returning the rig's surface-gap bodies from `listGaps`; it is a geometric Geometry preparation hook with no mass, gravity, equilibrium or simulation work.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: Called lazily only when a distance on a surface is first read; absent callback triggers one similarly scoped preparation.
- Direct calculation: Returns the prepared solids/map directly; no curves or poses are evaluated.
- Solving: No solve or simulation.
- Decomposition: Prepared per rig site id by `listGaps`.
- Bounds: Geometry surface-gap preparation carries its own exact shape bounds; no tolerance changes here.
- Simplification: Reuses the same prepared map across reads by the caller instead of rebuilding per query.
- Approximation: Geometry preparation is exact for the shape representation; no extra approximation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The callback is explicitly carried on `ISurfaces` beside the rig by the caller; Kinematics stores nothing globally and prepares only when absent. As long as the caller retains it for the rig lifetime, repeated reads reuse one preparation.

- satisfied: true

# src/services/AutoMovieKinematicsSurfacePreparing.ts#AutoMovieKinematicsSurfacePreparing.ISurfaces.lines

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`ISurfaces.lines` is an optional caller-held preparation callback returning surface-line bodies from `listLines`; it is a geometric Geometry preparation hook with no mass, gravity, equilibrium or simulation work.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: Invoked lazily when a line first meets a surface; absent callback prepares once at that use.
- Direct calculation: Returns the prepared Geometry line bodies directly.
- Solving: No solve or simulation.
- Decomposition: Prepared per rig solid/link by `listLines`.
- Bounds: Geometry line-preparation bounds are passed through; no tolerance changes.
- Simplification: Caller reuses one prepared line list across all line lays of the rig.
- Approximation: Exact shape representation from Geometry; no extra fitting.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The callback is caller-carried preparation on the body/surfaces; Kinematics keeps no global cache and does not prepare when the callback is supplied. Rebuilding is required only when the rig changes.

- satisfied: true

# src/services/AutoMovieKinematicsSurfacePreparing.ts#AutoMovieKinematicsSurfacePreparing.gaps

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`gaps` delegates to `listGaps` (`src/internal/surface-touch/listGaps.ts`), preparing `AutoMovieGeometrySurfaceGapOperations.prepareSurfaceGap` bodies for rig site solids. It is a generic geometric preparation over rig solids with no mass, gravity, equilibrium or simulation work.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: Iterates sites once, skips non-solid/duplicate solid ids, and prepares one body per distinct solid; no excluded physics work.
- Direct calculation: Each solid's gap body is prepared directly by Geometry `prepareSurfaceGap` from `solidOfSite`.
- Solving: No coordinate/target solve.
- Decomposition: Independent sites/solids are prepared separately into a Map keyed by solid id.
- Bounds: Missing solids are omitted; Geometry prep findings were reported at rig admission; no tolerance changes.
- Simplification: Duplicate solid ids reuse one prepared entry (`prepared.has`), and non-site solids are untouched.
- Approximation: Exact Geometry shape preparation; no numerical fitting.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`gaps` is stateless per call and returns a fresh Map for the caller to hold on the body/surfaces; it keeps no global cache.

- satisfied: true

# src/services/AutoMovieKinematicsSurfacePreparing.ts#AutoMovieKinematicsSurfacePreparing.lines

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`lines` delegates to `listLines` (`src/internal/frame-reading/listLines.ts`), preparing `AutoMovieGeometrySurfaceLineOperations.prepareSurfaceLine` bodies for each solid of an admitted rig. It is a generic geometric preparation with no mass, gravity, equilibrium or simulation work.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: Iterates `listSolids(rig)` once; solids without a line body are skipped; no body motion/physics work.
- Direct calculation: Each solid's line body is prepared directly by Geometry and tagged with its link/inWorld status.
- Solving: No coordinate/target solve.
- Decomposition: Independent per solid/link; one list preserves rig solid order.
- Bounds: Solid defects are handled at rig admission; Geometry preparation uses its exact shape bounds; no tolerance changes.
- Simplification: Single pass over solids with only surface-capable bodies retained.
- Approximation: Exact Geometry shape preparation; no extra approximation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`lines` is stateless per call and returns a fresh list for caller-held reuse on the surfaces/body; no global cache is kept.

- satisfied: true
