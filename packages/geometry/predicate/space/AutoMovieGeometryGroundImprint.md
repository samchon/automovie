# src/space/AutoMovieGeometryGroundImprint.ts#AutoMovieGeometryGroundImprint.IContact.surface

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[AutoMovieGeometryGroundImprint.IContact.surface](../../src/space/AutoMovieGeometryGroundImprint.ts) supplies a contact mesh at an authored second. [listImprintEvents](../../src/internal/ground-imprint/listImprintEvents.ts) samples the same callback for a stamp or a moving wheel before [readLowerSide](../../src/internal/ground-imprint/readLowerSide.ts) reads its underside.

The [public control](../../src/space/AutoMovieGeometryGroundImprint.test.ts#L132) is `src/space/AutoMovieGeometryGroundImprint.test.ts#invokes IContact.surface only during prepare, reuses prepared history with zero replay, and preserves edit/undo parity`. Geometry has no observed result for the changed revision and its consumers.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only valid contacts call the source. Neither mass nor an inferred motion is needed.
- Shape construction: Use the supplied triangles. The event stack reuses the midpoint mesh in both child intervals.
- Spatial queries: [movesWithin](../../src/internal/ground-imprint/movesWithin.ts) compares corresponding positions. This stage does no point location.
- Coupling: The next subdivision depends on the sampled motion and material spacing, independently of the applied load.
- Numerical decisions: If no represented midpoint separates the ends, the reader compares the endpoint meshes directly. [movesWithin](../../src/internal/ground-imprint/movesWithin.ts) compares uncertain squared motion against spacing on a common dyadic grid. Exact fallback counts are unobserved.
- Approximation: An excursion between identical start, middle and end poses is invisible. Sampling cannot certify arbitrary callbacks.

An instantaneous press costs one call. A stationary interval with a distinct midpoint costs three. Each split adds at most two new samples instead of rereading both endpoints for both children. The moving and discontinuous cases lack an observed count.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

[prepareGroundImprint](../../src/internal/ground-imprint/prepareGroundImprint.ts) consumes the ordered event streams once. Editing a pose or spacing needs fresh samples. Prepared reads make zero calls to the source. The edit and undo comparison is pending.

- satisfied: false

# src/space/AutoMovieGeometryGroundImprint.ts#AutoMovieGeometryGroundImprint.IPrepared.at

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[AutoMovieGeometryGroundImprint.IPrepared.at](../../src/space/AutoMovieGeometryGroundImprint.ts) returns a ground reader for an authored second. [readImprintedGround](../../src/internal/ground-imprint/readImprintedGround.ts) overlays histories on either a level or a sloping base and preserves the base friction.

The [public control](../../src/space/AutoMovieGeometryGroundImprint.test.ts#L120) is `src/space/AutoMovieGeometryGroundImprint.test.ts#presses a slope from the height it has, and a pose without a load as it stands`. Geometry has no observed result for the changed revision and its consumers.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: The height path skips slope and normal work. Before the first change the base suffices.
- Shape construction: No mesh is rebuilt. Changes are scalar displacements of lattice columns.
- Spatial queries: At most two indexed rows and four column histories contribute to a cell. Missing columns contribute zero.
- Coupling: The same four displacements determine both bilinear height and slopes for a combined sample. A missing base normal stays unavailable.
- Numerical decisions: A history search takes the last write at or before the probe, including equal times.
- Approximation: Interpolation defines the represented lattice. A bound against a finer contact surface is unavailable.

For h events per column, each of four lookups is constant for a singleton or logarithmic in h. Replaying all earlier contact triangles would grow with event count. Independent normal and visit measurements are outstanding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

[prepareGroundImprint](../../src/internal/ground-imprint/prepareGroundImprint.ts) installs one reader per changed column with a prepared upper bound for multiple entries. Time changes do not rebuild coverage. Base or material changes require fresh preparation. Retention across edits remains unobserved.

- satisfied: false

# src/space/AutoMovieGeometryGroundImprint.ts#AutoMovieGeometryGroundImprint.IPrepared.sunk

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[AutoMovieGeometryGroundImprint.IPrepared.sunk](../../src/space/AutoMovieGeometryGroundImprint.ts) selects the sink history of a contact by its declaration ordinal. [readImprintSink](../../src/internal/ground-imprint/readImprintSink.ts) serves either an imposed pose or a load-bearing press.

The [public control](../../src/space/AutoMovieGeometryGroundImprint.test.ts#L132) is `src/space/AutoMovieGeometryGroundImprint.test.ts#invokes IContact.surface only during prepare, reuses prepared history with zero replay, and preserves edit/undo parity`. Geometry has no observed result for the changed revision and its consumers.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: The query needs only the stored lift with reversed sign. No new triangle or load calculation occurs.
- Shape construction: There are no faces in a sink history.
- Spatial queries: Indexing the contact replaces a spatial search. Unknown and empty histories use zero.
- Coupling: The lift was established contemporaneously with the print. Later material motion does not change an earlier lift.
- Numerical decisions: The contact end excludes that instant. The last event at equality wins. A span that overflows uses half-scaled times and [mixGroundHeight](../../src/internal/surface-ground/mixGroundHeight.ts) blends the two sink values.
- Approximation: Sink changes linearly between presses and holds until release after the final sample. The body trajectory between sampled poses remains unverified.

An empty or single history uses constant work and multiple entries use a binary search instead of a full replay. Boundary, duplicate-time and edit controls remain unobserved.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

[prepareGroundImprint](../../src/internal/ground-imprint/prepareGroundImprint.ts) constructs the readers once and returns them by index. Contact or material edits can change the sequence. No cross-request cache is required. Undo parity remains unverified.

- satisfied: false

# src/space/AutoMovieGeometryGroundImprint.ts#AutoMovieGeometryGroundImprint.prepare

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[AutoMovieGeometryGroundImprint.prepare](../../src/space/AutoMovieGeometryGroundImprint.ts) turns contacts and material into a chronological displacement record in [prepareGroundImprint](../../src/internal/ground-imprint/prepareGroundImprint.ts). An imposed shoe pose and a loaded rolling body share the raster and histories.

The [public control](../../src/space/AutoMovieGeometryGroundImprint.test.ts#L69) is `src/space/AutoMovieGeometryGroundImprint.test.ts#raises beside the print what it does not compress and keeps the volume`. Geometry has no observed result for the changed revision and its consumers.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Material faults stop work. Independent contact time and load warnings exclude a bad contact. Full compression skips displaced-volume maps and a vertical repose skips release and slide tracking.
- Shape construction: [readLowerSide](../../src/internal/ground-imprint/readLowerSide.ts) covers lattice points of supplied triangles. [spreadImprint](../../src/internal/ground-imprint/spreadImprint.ts) redistributes the uncompressed part.
- Spatial queries: Only covered columns and active neighbours are visited. Unsafe lattice indices return a located failure.
- Coupling: [liftOfLoad](../../src/internal/ground-imprint/liftOfLoad.ts) uses the bearing columns before pressing. [slideImprint](../../src/internal/ground-imprint/slideImprint.ts) then transfers excess between free neighbours, reporting a rounding stall.
- Numerical decisions: A heap orders equal event times by declaration index. The edge height limit divides the requested slope by the square root of two to bound the two gradient components.
- Approximation: Spacing and deviation control separate sampling and relaxation errors. The callback path lacks a continuous error guarantee.

For E events and C active contacts the merge takes O(E log(C+1)) comparisons with one cursor per stream. Full compression saves one map write per pressed column and at 90 degrees no slide pass is needed. Independent volume, residual and ordered warning results are pending.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

One preparation retains sparse column and sink histories for all times. No later probe resamples a body. A changed early contact can affect every later press. Fresh versus retained edit and undo counts are unavailable.

- satisfied: false
