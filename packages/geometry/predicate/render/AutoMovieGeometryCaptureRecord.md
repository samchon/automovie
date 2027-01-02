# src/render/AutoMovieGeometryCaptureRecord.ts#AutoMovieGeometryCaptureRecord.isFileName

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`isFileName` forwards a value to `src/internal/capture-journal/isCaptureFileName.ts#isCaptureFileName`, accepting only a stored name that addresses one file in the capture folder. It applies the same filename rule to every journal input and computes no geometry.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the filename-admission boolean is produced.
- Shape construction: No shape is constructed.
- Spatial queries: No spatial query is performed.
- Coupling: The capture-journal helper owns the single filename grammar used by journal readers.
- Numerical decisions: No numerical decision is made.
- Approximation: Matching is exact with no normalization or approximation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The check is stateless and allocates no cache; it reads only the supplied value.

- satisfied: true

# src/render/AutoMovieGeometryCaptureRecord.ts#AutoMovieGeometryCaptureRecord.ownedFiles

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`ownedFiles` delegates to `src/internal/capture-journal/readOwnedCaptureFiles.ts#readOwnedCaptureFiles`, returning locally owned filenames from a running or complete capture journal or null when the value is not an admitted journal. It handles every journal shape and computes no geometry.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the owned filename list or null is returned.
- Shape construction: No shape is constructed.
- Spatial queries: No spatial query is performed.
- Coupling: Journal structure and filename validity are coupled in one reader so returned names are locally owned.
- Numerical decisions: No numerical decision is made.
- Approximation: No approximation is used; malformed journals return null or findings as the helper defines.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The reader parses the supplied journal once per call with no retained cache; repeated calls on the same value return equal lists or null.

- satisfied: true

# src/render/AutoMovieGeometryCaptureRecord.ts#AutoMovieGeometryCaptureRecord.picks

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`picks` delegates to `src/internal/capture-inspection/readCapturePicks.ts#readCapturePicks`, validating each pick's point within the picture, nearest-first hits and skipped paths, and refusing hits naming no triangle place. It covers every drawn row's parsed picks and computes no geometry.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the ordered validated pick records or null are produced.
- Shape construction: No shape is constructed.
- Spatial queries: Picks carry recorded points; validation checks containment and ordering without solving geometry.
- Coupling: Point-in-picture validation and hit-surface validation are combined in one reader so accepted picks remain self-consistent.
- Numerical decisions: Coordinates and distances are compared using the retained numeric values as defined by the reader.
- Approximation: No approximation is introduced; malformed input becomes null rather than a repaired pick.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The reader reads only the supplied value and retains no state or cache.

- satisfied: true

# src/render/AutoMovieGeometryCaptureRecord.ts#AutoMovieGeometryCaptureRecord.comparison

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`comparison` delegates to `src/internal/capture-stills/readCaptureComparison.ts#readCaptureComparison`, admitting a complete comparable round with cells, optional retained source trails and optional audit. It serves every stored capture comparison and computes no geometry.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the admitted comparison record or null is returned.
- Shape construction: No shape is constructed.
- Spatial queries: No spatial query is performed.
- Coupling: Complete-round, cell and trail validation are coupled in one reader so accepted comparisons are internally consistent.
- Numerical decisions: Numeric fields are validated as recorded; no tolerance is applied to stored values.
- Approximation: No approximation is used; incomplete or malformed records return null.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The operation parses the record afresh with no cache and does not mutate the value.

- satisfied: true

# src/render/AutoMovieGeometryCaptureRecord.ts#AutoMovieGeometryCaptureRecord.retainedFrames

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`retainedFrames` delegates to `src/internal/capture-stills/readRetainedCaptureFrames.ts#readRetainedCaptureFrames`, admitting complete capture records with stills, subject and source clock while returning null for incomplete records. It covers every retained-still consumer below Render and computes no geometry.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the retained stills and source record or null are produced.
- Shape construction: No shape is constructed.
- Spatial queries: No spatial query is performed.
- Coupling: Subject, drawn cells and source clock checks are coupled in one reader so accepted frames have a complete source.
- Numerical decisions: Video clocks and timestamps are validated from recorded data without interpolation.
- Approximation: No approximation is used; incomplete records are refused.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Each call reads the supplied record without retained cache; stored still addresses are reused directly from the record.

- satisfied: true

# src/render/AutoMovieGeometryCaptureRecord.ts#AutoMovieGeometryCaptureRecord.describeWorldFrame

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`describeWorldFrame` delegates to `src/internal/capture-stills/describeWorldFrame.ts#describeWorldFrame`, producing the exact frame-description text whose SHA-256 a sealed record states as `worldFrameSha256`. It applies to every frame id and computes no geometry.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the frame-identity text is produced.
- Shape construction: No shape is constructed.
- Spatial queries: No spatial query is performed.
- Coupling: The description format is shared with capture sealing so digests compare equal.
- Numerical decisions: No numerical decision is made; text encoding is exact.
- Approximation: No approximation is used.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The function is a pure deterministic text construction with no cache; equal ids yield identical text.

- satisfied: true

# src/render/AutoMovieGeometryCaptureRecord.ts#AutoMovieGeometryCaptureRecord.worldRoot

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`worldRoot` delegates to `src/internal/capture-stills/readCaptureWorldRoot.ts#readCaptureWorldRoot`, admitting a complete comparable round's subject clock, rows, files, measured root and played cue, or null otherwise. It serves world-root comparison consumers below Render and computes no geometry.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the admitted root comparison record or null is produced.
- Shape construction: No shape is constructed.
- Spatial queries: No spatial query is performed; recorded root data is validated structurally.
- Coupling: Clock, row and file checks are coupled in one reader so the admitted record is complete.
- Numerical decisions: Stored clock and frame values are preserved exactly; completeness is decided structurally.
- Approximation: No approximation is used; incomplete records return null.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The reader parses the supplied value per call with no cache or mutation.

- satisfied: true

# src/render/AutoMovieGeometryCaptureRecord.ts#AutoMovieGeometryCaptureRecord.observe

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`observe` delegates to `src/internal/capture-inspection/readCaptureObservation.ts#readCaptureObservation`, returning diagnostic observations and findings for complete rounds including usable cell clocks, coverage, findings, still identities and aligned motion trails. It accepts older records omitting sheet layout and audit counters and computes no geometry.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the observation record or structured observation errors are produced.
- Shape construction: No shape is constructed.
- Spatial queries: No spatial query is performed; trails and clock alignment are validated from retained values.
- Coupling: Clock, coverage, findings and identity checks are coupled so returned observations reference one consistent record.
- Numerical decisions: Cell clocks and trail cubes are checked against recorded timing and positions using the reader's exact structural rules.
- Approximation: No approximation is used; malformed retained trails make the record unreadable instead of being dropped.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The reader parses and validates the record per call without cached preparation; malformed data produces findings rather than a partial cached result.

- satisfied: true

# src/render/AutoMovieGeometryCaptureRecord.ts#AutoMovieGeometryCaptureRecord.prepareCoverage

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`prepareCoverage` calls `AutoMovieGeometryCaptureRecord.observe` and delegates to `src/internal/capture-inspection/prepareCaptureCoverage.ts#prepareCaptureCoverage`, selecting covered drawn cells for the requested diagnostic window or returning a settled outcome without reading stills. It covers every capture record and computes no geometric shape.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the settled outcome or selected covered cells and still paths with an evaluator are produced.
- Shape construction: No shape is constructed.
- Spatial queries: No spatial query is performed; coverage selection scans recorded cells against the query.
- Coupling: Observation, cell selection and digest evaluation are coupled in one prepared result so the evaluator sees exactly the selected cells.
- Numerical decisions: Time-window inclusion and cell coverage use the recorded clocks and query bounds as defined by the helper.
- Approximation: No approximation is used; settled cases demand no stills and unresolved cases remain evaluable.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The record is observed once per call and the returned coverage object reuses that observation across digest evaluations; no hidden global cache is created.

- satisfied: true
