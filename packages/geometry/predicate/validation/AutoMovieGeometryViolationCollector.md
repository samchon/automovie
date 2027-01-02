# src/validation/AutoMovieGeometryViolationCollector.ts#AutoMovieGeometryViolationCollector.appendNested

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`AutoMovieGeometryViolationCollector.appendNested` forwards a collector, nested validation and path rerooter to `src/internal/validation-shared/appendNested.ts#appendNested`, appending nested errors before warnings in order. The policy covers every caller's paths through the supplied rerooter and does no geometric measurement.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the nested violations are appended; no geometry or physical query is demanded.
- Shape construction: No shape is constructed.
- Spatial queries: No spatial query is performed.
- Coupling: Path rerooting and error-before-warning ordering stay in one helper for all validation callers.
- Numerical decisions: No numeric decision is made.
- Approximation: Findings are copied exactly with no approximation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The static helper delegates directly each call without introducing a cache; the collector instance receives the appended findings in insertion order.

- satisfied: true

# src/validation/AutoMovieGeometryViolationCollector.ts#AutoMovieGeometryViolationCollector.prototype.push

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

The instance `push` method builds one canonical violation through `src/internal/validation-diagnostics/violation.ts#violation` and appends it to the collector in traversal order, with the caller's severity. It accepts every violation kind and path uniformly and performs no geometric calculation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only one canonical violation record is produced.
- Shape construction: No shape is constructed.
- Spatial queries: No spatial query is performed.
- Coupling: Canonical violation wording and fields are owned by the shared `violation` helper.
- Numerical decisions: Overshoot values are carried through unchanged; no sign or bound is derived here.
- Approximation: No approximation is used; the supplied value and overshoot are preserved.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The collector is a caller-owned mutable sink; this method only appends to its `items` array and keeps no cross-request cache. Repeated pushes preserve insertion order.

- satisfied: true

# src/validation/AutoMovieGeometryViolationCollector.ts#AutoMovieGeometryViolationCollector.prototype.warn

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

The instance `warn` method calls the collector's own `push` with severity `"warning"`, sharing the canonical violation construction while keeping physical-plausibility advice non-failing. It computes no geometry.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only one warning-severity canonical violation is produced.
- Shape construction: No shape is constructed.
- Spatial queries: No spatial query is performed.
- Coupling: The operation reuses `push` so warning and error records share fields and ordering.
- Numerical decisions: The supplied overshoot is passed through without reinterpretation.
- Approximation: No approximation is used.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The method reuses the collector's existing insertion storage with no additional allocation or hidden cache; order is preserved in `items`.

- satisfied: true

# src/validation/AutoMovieGeometryViolationCollector.ts#AutoMovieGeometryViolationCollector.prototype.range

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`range` checks one numeric value against a closed `[min, max]` interval, pushing a `"range"` violation with formatted interval and invalid-value text unless the value lies inside; `NaN` always fails. The same comparison serves every numeric field and computes no other geometry.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the closed-interval membership check and its canonical finding are produced.
- Shape construction: No shape is constructed.
- Spatial queries: No spatial query is performed.
- Coupling: Invalid-value formatting is shared with `describeInvalidValue`, and the final record is completed with range reason and fix.
- Numerical decisions: The comparison `value >= min && value <= max` is exact binary64 inclusive and naturally rejects `NaN`.
- Approximation: No tolerance or approximation is introduced beyond the stated inclusive interval.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The check reads its arguments and appends directly without retained state or caches; the shared helpers describe and construct findings.

- satisfied: true

# src/validation/AutoMovieGeometryViolationCollector.ts#AutoMovieGeometryViolationCollector.prototype.nonEmpty

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`nonEmpty` checks that a string contains a non-whitespace character and otherwise pushes a `"type"` violation labeled with the caller's field name. It treats every string uniformly and performs no geometric measurement.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the non-emptiness verdict and its finding are produced.
- Shape construction: No shape is constructed.
- Spatial queries: No spatial query is performed.
- Coupling: The finding is emitted through `push` so severity, path and value stay canonical.
- Numerical decisions: Whitespace detection uses JavaScript `trim` on the text length; no tolerance exists.
- Approximation: No approximation is used.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The check delegates finding construction to existing collector storage with no cache; each call independently inspects its string.

- satisfied: true

# src/validation/AutoMovieGeometryViolationCollector.ts#AutoMovieGeometryViolationCollector.prototype.direction

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`direction` validates that a provided vector has a length that can be normalized using `src/internal/direction-admission/directionLength.ts#directionLength`, pushing a `"range"` violation otherwise. The test covers every admitted direction of any magnitude and computes no shape property beyond length admissibility.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the direction's normalizability is decided from its length, with no mass or inertia involved.
- Shape construction: No shape is constructed.
- Spatial queries: No spatial query is performed.
- Coupling: The direction-length law is shared through `directionLength` so all direction validators agree on overflow and underflow.
- Numerical decisions: Admissibility derives from the shared scale-safe length reader returning `null` for unnormalizable directions; no epsilon is invented here.
- Approximation: No approximation is used; invalid lengths are rejected rather than clamped.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The method calls the shared length helper per check and appends only on failure; it retains no table or hidden cache.

- satisfied: true

# src/validation/AutoMovieGeometryViolationCollector.ts#AutoMovieGeometryViolationCollector.prototype.positive

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`positive` accepts a finite number strictly greater than zero and pushes a `"range"` violation for zero, negative, infinite, nonfinite or missing values, reporting missing as `null`. The rule is uniform for every positive field and computes no geometric shape.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the positivity condition and its canonical finding are produced.
- Shape construction: No shape is constructed.
- Spatial queries: No spatial query is performed.
- Coupling: The finding goes through `push`, keeping field and message conventions shared.
- Numerical decisions: The test `value !== undefined && value > 0 && value < Infinity` rejects `NaN`, zero, negatives and infinities exactly.
- Approximation: No approximation or lower tolerance is introduced.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The check is direct and stateless, allocating only a violation on failure; no cache is held.

- satisfied: true

# src/validation/AutoMovieGeometryViolationCollector.ts#AutoMovieGeometryViolationCollector.prototype.unitQuaternion

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`unitQuaternion` checks a quaternion's norm against `UNIT_TOLERANCE` using `hypotBinary64` and pushes a `"range"` violation with the measured norm when the norm differs by more than that tolerance. It applies one rule to every rotation and computes no mass or inertia.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only unit-norm quaternion membership and its finding are produced.
- Shape construction: No shape is constructed; the four components are read once for the norm.
- Spatial queries: No spatial query is performed.
- Coupling: The shared `hypotBinary64` and `UNIT_TOLERANCE` own scale-safe norm evaluation and tolerance.
- Numerical decisions: The accepted band `|norm - 1| <= UNIT_TOLERANCE` matches the engine's binary64 quaternion admission, using scaled hypot to avoid overflow.
- Approximation: The check uses the project tolerance rather than exact norm equality, as stated by the violation contract.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The method reuses shared numeric helpers and appends through `push`; no retained state or hidden cache is introduced.

- satisfied: true

# src/validation/AutoMovieGeometryViolationCollector.ts#AutoMovieGeometryViolationCollector.prototype.toValidation

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`toValidation` folds the collector's items through `src/internal/validation-shared/toValidation.ts#toValidation`, returning separate ordered errors and warnings while retaining the collector's item order. The same partition applies to every validation producer.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the partitioned validation result is produced; no geometry is evaluated.
- Shape construction: No shape is constructed.
- Spatial queries: No spatial query is performed.
- Coupling: Error/warning separation is owned by the shared `toValidation` helper.
- Numerical decisions: No numeric decision is made; severity classification follows each finding's recorded severity.
- Approximation: Findings are preserved exactly without approximation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The read forms a fresh validation object from the existing `items` array without mutating or caching across calls; repeated reads of unchanged items agree.

- satisfied: true
