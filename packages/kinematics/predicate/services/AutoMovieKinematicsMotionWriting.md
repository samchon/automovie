# src/services/AutoMovieKinematicsMotionWriting.ts#AutoMovieKinematicsMotionWriting.draft

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`draft` delegates to `draftStagedMotion` (`src/internal/staged-motion/draftStagedMotion.ts`), which writes curves, stored loose states, placements and events through `writeCurves`/`writeEvents` without a digest or full form tests. It is a generic motion serializer using Interface/Geometry data, with no gravity, mass, equilibrium or simulation calculation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: It writes exactly the supplied pieces/loose states/events in one pass; absent entries are omitted, and no excluded physics work runs.
- Direct calculation: Values and curves are copied directly into staged arrays/records by `writeCurves`; event seconds are placed from supplied events.
- Solving: No coordinate or target is solved and no simulation occurs.
- Decomposition: Writing separates curves, bodies/loose states and events, preserving input order and statement-derived event order.
- Bounds: Stated tolerances/findings are passed through; no values are clipped or widened.
- Simplification: Curves and still arrays are stored once by index/reference without digest or duplicate copying; equal curves may share storage through `writeCurves`.
- Approximation: It only serializes supplied curves at their stored coefficients; no fitting or interpolation is added.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`draft` is a single-pass writer with only local indexes; it retains no cache and is intended for intermediate use only once by the caller, who later writes the final accepted motion through `write`. It does not solve or prepare motion curves itself.

- satisfied: true

# src/services/AutoMovieKinematicsMotionWriting.ts#AutoMovieKinematicsMotionWriting.write

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`write` delegates to `writeStagedMotion` (`src/internal/staged-motion/writeStagedMotion.ts`), which builds curves/bodies/events, tests the form through `AutoMovieKinematicsMotionChecking.check`, checks seams with a temporary playback (`prepareStagedMotion`, `readStagedMotion`) and digests the result. It is a generic writer with Geometry/Interface dependencies and no gravity, mass, equilibrium or simulation computation; the temporary playback requests no mass.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: It writes the supplied movement once, only preparing seams for bodies with multiple placements/parted links, and checks the resulting motion once; zero excluded physics work runs.
- Direct calculation: Curves/events/digests are assembled directly by `writeCurves`, `writeEvents`, `turnFrames`, `placeEvents` and `digestStagedMotion`.
- Solving: No coordinate is solved; seam readings use the written curves' playback, not a re-solve or simulation.
- Decomposition: Writing is separated into curves/bodies, events, seam placement and grouping; only bodies needing seam checks are swept.
- Bounds: Motion checking and seam checks report faults as findings; tolerance comes from staging and is not altered.
- Simplification: Equal curves/structures and shared relation frames are reused; one temporary playback serves all seam checks when needed.
- Approximation: The written motion carries the supplied curves and events exactly; any damaged attitude/curve is reported rather than silently changed.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`write` builds the motion once per call, runs the checker once, and keeps no cache; the temporary seam playback is local and discarded. A changed movement or input is fully rewritten and rechecked, producing equal digests for equal motions.

- satisfied: true
