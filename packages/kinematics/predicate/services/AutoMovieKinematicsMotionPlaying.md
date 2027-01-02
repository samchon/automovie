# src/services/AutoMovieKinematicsMotionPlaying.ts#AutoMovieKinematicsMotionPlaying.prepare

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`prepare` delegates to `prepareMotionReader` (`src/internal/staged-motion/prepareMotionReader.ts`), which prepares a playback reader through `prepareStagedMotion`/`readStagedMotion` and returns `read`/`batch`. It evaluates only stored curves and rig frames through Geometry, is generic over bodies/motions, and performs no gravity, mass, equilibrium or simulation (mass weighing in `prepareStagedMotion` is invoked only if a `want.mass` is requested, and this reader requests no mass).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: Only selected bodies and their holders are prepared; non-selected bodies are marked absent, and no excluded physics work runs.
- Direct calculation: `readStagedMotion` evaluates prepared polynomial curves and composes link frames directly at the requested second/side; no pose solve occurs.
- Solving: No coordinate or target is solved during preparation or reading; no simulation or physics fallback is used.
- Decomposition: Prepared playback sections split at curve/placement changes and group independent curve readers; body selection restricts computed holder chains.
- Bounds: Readings are exact polynomial evaluations; times choose nearest stored piece by section/time search, with no tolerance relaxation.
- Simplification: Each curve is laid into a flat slot once and reused through shared groups; `readCursor`/`batchCursor` only guide search, and invalid hints are revalidated.
- Approximation: Curve pieces are read exactly; no interpolation beyond the stored cubics and no hidden fitting.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`prepare` builds the playback once and returns a reader whose reads depend only on `second`/`side`/`rates`/`stated`; returned arrays belong to the caller and are not overwritten. Cursor arrays are revalidated per request, so forward, reverse and arbitrary seeks agree; no global/hidden result cache exists.

- satisfied: true

# src/services/AutoMovieKinematicsMotionPlaying.ts#AutoMovieKinematicsMotionPlaying.state

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`state` delegates to `readMotionState` (`src/internal/staged-motion/readMotionState.ts`), which reads placements/rates at one moment through `prepareStagedMotion`/`playMoment`/`sampleBodies` and emits the handoff state. It is a generic motion-state query, uses Geometry/Interface, and performs no gravity, mass, equilibrium or simulation (no mass want is requested).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: Only motion bodies and relations at the requested moment are processed; absent/partial bodies get their wall state, and no excluded physics work occurs.
- Direct calculation: Places, velocities, values and rates come directly from prepared polynomial evaluation; held relations copy curve values and attitude normalization directly.
- Solving: No coordinate or target is solved; no simulation or physics fallback exists.
- Decomposition: One moment playback is prepared once; section relations and held placements are mapped by index, and `sampleBodies` builds each body state independently.
- Bounds: A second outside the motion clips to nearest end and reports a `range` finding; values/rates are exact curve reads without tolerance changes.
- Simplification: `playMoment` shares one moment playback across bodies; unplayed curves are read directly, and reused `values` slices avoid duplicate reads.
- Approximation: Exact curve evaluation; -0 handling preserves bitwise agreement, no interpolation error is introduced.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`state` builds a dedicated one-moment playback per call and retains nothing; callers get a fresh immutable state object. The result matches `prepare`'s reader at the same moment because both use `prepareStagedMotion`/`playMoment`.

- satisfied: true

# src/services/AutoMovieKinematicsMotionPlaying.ts#AutoMovieKinematicsMotionPlaying.whole

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`whole` delegates to `wholeMotion` (`src/internal/staged-motion/wholeMotion.ts`), which expands admitted rigs to include follower links and coordinates via `AutoMovieGeometryRigPoseOperations.prepareWholeRig`. It is a generic motion-form utility with no dynamics, mass, gravity, equilibrium or simulation work.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: Bodies whose rig is already whole return unchanged (`every ... return motion`); only rigs with omitted follower links are expanded once per unique rig.
- Direct calculation: Coordinates/curves are appended directly from the whole rig and existing body arrays; no formula or curve is evaluated.
- Solving: No coordinate or target is solved.
- Decomposition: Expansion is per body with a `Map` caching the prepared whole rig per rig object; the rest of the motion arrays stay shared.
- Bounds: Existing coordinates and still values are preserved by copy with rest defaults; no tolerance is involved.
- Simplification: Reuses one whole-rig preparation per unique rig via `expanded` map; returns the original motion object when nothing changes.
- Approximation: Exact structural expansion, no numeric approximation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`whole` builds only a local `expanded` map per call and returns the original object if no expansion is needed; it keeps no cache and preserves all numbers, letting readers place followers from leaders.

- satisfied: true
