# src/validation/AutoMovieGeometryViolationCollector.ts#AutoMovieGeometryViolationCollector.appendNested

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns deterministic rerooting and appending of nested validation results (errors before warnings, preserving insertion order, treating `$` literally, and retaining unchanged-path findings untouched) in `src/internal/validation-shared/appendNested.ts` without caller-specific rules. Covered via internal `validation-shared` tests in an earlier engine suite.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied in `appendNested.ts`; copies only findings whose path changed under `reroot` and retains unchanged-path findings directly.
- Shape construction: Reviewed and inapplicable; diagnostic aggregation helper.
- Spatial queries: Reviewed and inapplicable; linear finding append.
- Coupling: Reviewed and applied across nested validators.
- Numerical decisions: Reviewed and applied; previously verified directly in `AutoMovieGeometryViolationCollector.test.ts` (also covered by `sharedOperations.test.ts`) for error-before-warning order, literal `$` path preservation (`root.a.$&`), and unchanged-path reference identity (`target.items[1] === childValidation.warnings![0]`).
- Approximation: Reviewed and inapplicable; exact finding forwarding.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless static method appending strictly into caller-provided `collector` (`appendNested.ts`). Builds no spatial, loft, winding, or skin index, and firsthand source audit confirms zero global, `WeakMap`, input-attached, or argument-passed caches.

- satisfied: true

# src/validation/AutoMovieGeometryViolationCollector.ts#AutoMovieGeometryViolationCollector.prototype.push

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns appending canonical `IAutoMovieConstraintViolation` records in traversal order onto `AutoMovieGeometryViolationCollector.items` in `src/validation/AutoMovieGeometryViolationCollector.ts` without caller-specific rules. Earlier checks verified severity, overshoot, path, and insertion order in `src/validation/AutoMovieGeometryViolationCollector.test.ts`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied in `AutoMovieGeometryViolationCollector.ts`; appends one canonical violation record directly in `O(1)` amortized time.
- Shape construction: Reviewed and inapplicable; diagnostic collector method.
- Spatial queries: Reviewed and inapplicable; array push only.
- Coupling: Reviewed and applied via shared `violation(...)`.
- Numerical decisions: Reviewed and inapplicable; stores supplied metadata directly (`AutoMovieGeometryViolationCollector.test.ts`).
- Approximation: Reviewed and inapplicable; exact recording.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Instance-scoped mutable collector owned by caller (`AutoMovieGeometryViolationCollector.test.ts`). Builds no spatial, loft, winding, or skin index, and firsthand source audit confirms zero global, `WeakMap`, input-attached, or argument-passed caches.

- satisfied: true

# src/validation/AutoMovieGeometryViolationCollector.ts#AutoMovieGeometryViolationCollector.prototype.warn

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns appending `"warning"`-severity plausibility findings without failing validation via `AutoMovieGeometryViolationCollector.prototype.warn` in `src/validation/AutoMovieGeometryViolationCollector.ts` without caller-specific rules. Earlier checks passed alongside errors and warning-only passing validations in `src/validation/AutoMovieGeometryViolationCollector.test.ts`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied; delegates directly to `this.push(..., "warning")` with zero duplicated formatting logic.
- Shape construction: Reviewed and inapplicable; diagnostic helper.
- Spatial queries: Reviewed and inapplicable; array append only.
- Coupling: Reviewed and applied over `push`.
- Numerical decisions: Reviewed and inapplicable; exact severity tag `"warning"` previously verified in `AutoMovieGeometryViolationCollector.test.ts`.
- Approximation: Reviewed and inapplicable; exact recording.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Instance-scoped collector method (`AutoMovieGeometryViolationCollector.test.ts`). Builds no spatial, loft, winding, or skin index, and firsthand source audit confirms zero global, `WeakMap`, input-attached, or argument-passed caches.

- satisfied: true

# src/validation/AutoMovieGeometryViolationCollector.ts#AutoMovieGeometryViolationCollector.prototype.range

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns closed-interval `[min, max]` validation (`NaN` always fails) appending formatted `range` findings in `src/validation/AutoMovieGeometryViolationCollector.ts` without caller-specific rules. Earlier checks passed on endpoints, `Infinity`, out-of-range, `NaN`, and `+-Infinity` in `src/validation/AutoMovieGeometryViolationCollector.test.ts`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied; returns immediately on `value >= min && value <= max` with zero string formatting or object allocation on valid inputs.
- Shape construction: Reviewed and inapplicable; scalar range check.
- Spatial queries: Reviewed and inapplicable; scalar comparison.
- Coupling: Reviewed and applied cleanly.
- Numerical decisions: Reviewed and applied; `value >= min && value <= max` rejects `NaN` and out-of-range values cleanly, previously verified in `AutoMovieGeometryViolationCollector.test.ts`.
- Approximation: Reviewed and inapplicable; exact closed-interval predicate.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Instance-scoped collector method with zero allocations on valid inputs (`AutoMovieGeometryViolationCollector.test.ts`). Builds no spatial, loft, winding, or skin index, and firsthand source audit confirms zero global, `WeakMap`, input-attached, or argument-passed caches.

- satisfied: true

# src/validation/AutoMovieGeometryViolationCollector.ts#AutoMovieGeometryViolationCollector.prototype.nonEmpty

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns non-blank string validation (`value.trim().length === 0`) appending canonical `"type"` findings in `src/validation/AutoMovieGeometryViolationCollector.ts` without caller-specific rules. Earlier checks passed on valid, empty, and whitespace-only strings in `src/validation/AutoMovieGeometryViolationCollector.test.ts`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied; pushes a finding only when trimmed length is zero, allocating no diagnostic strings on valid inputs.
- Shape construction: Reviewed and inapplicable; string validator.
- Spatial queries: Reviewed and inapplicable; constant string trim check.
- Coupling: Reviewed and applied cleanly.
- Numerical decisions: Reviewed and inapplicable; previously verified in `AutoMovieGeometryViolationCollector.test.ts`.
- Approximation: Reviewed and inapplicable; exact non-blank check.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Instance-scoped collector method (`AutoMovieGeometryViolationCollector.test.ts`). Builds no spatial, loft, winding, or skin index, and firsthand source audit confirms zero global, `WeakMap`, input-attached, or argument-passed caches.

- satisfied: true

# src/validation/AutoMovieGeometryViolationCollector.ts#AutoMovieGeometryViolationCollector.prototype.direction

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns normalizable-direction validation (rejecting zero, subnormal, and nonfinite vectors via `directionLength`) in `src/validation/AutoMovieGeometryViolationCollector.ts` without caller-specific rules. Earlier checks passed on axis, `1e100` diagonal, zero, `2^-1050` subnormal, `NaN`, and `Infinity` vectors in `src/validation/AutoMovieGeometryViolationCollector.test.ts`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied; checks `directionLength(value) === null` with zero allocations on valid directions and formats a finding only on refusal.
- Shape construction: Reviewed and inapplicable; direction admission predicate.
- Spatial queries: Reviewed and inapplicable; scalar norm check.
- Coupling: Reviewed and applied via shared `directionLength`.
- Numerical decisions: Reviewed and applied; admits `1e100` normals while rejecting zero, `2^-1050` subnormal, `NaN`, and `Infinity` (`AutoMovieGeometryViolationCollector.test.ts`).
- Approximation: Reviewed and inapplicable; exact representability check.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Instance-scoped collector method (`AutoMovieGeometryViolationCollector.test.ts`). Builds no spatial, loft, winding, or skin index, and firsthand source audit confirms zero global, `WeakMap`, input-attached, or argument-passed caches.

- satisfied: true

# src/validation/AutoMovieGeometryViolationCollector.ts#AutoMovieGeometryViolationCollector.prototype.positive

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns strictly-positive finite scalar validation (`value !== undefined && value > 0 && value < Infinity`, reporting missing values as `null`) in `src/validation/AutoMovieGeometryViolationCollector.ts` without caller-specific rules. Earlier checks passed on `2^-1050`, `1`, `Number.MAX_VALUE`, `undefined`, `0`, `-0`, `-1`, `NaN`, and `+-Infinity` in `src/validation/AutoMovieGeometryViolationCollector.test.ts`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied; zero allocations on valid positive finite values, formatting a finding only on refusal.
- Shape construction: Reviewed and inapplicable; scalar positivity check.
- Spatial queries: Reviewed and inapplicable; scalar comparison.
- Coupling: Reviewed and applied cleanly.
- Numerical decisions: Reviewed and applied; rejects `undefined`, `0`, `-0`, negative, `NaN`, and `+-Infinity` while admitting `2^-1050` and `Number.MAX_VALUE` (`AutoMovieGeometryViolationCollector.test.ts`).
- Approximation: Reviewed and inapplicable; exact positivity predicate.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Instance-scoped collector method (`AutoMovieGeometryViolationCollector.test.ts`). Builds no spatial, loft, winding, or skin index, and firsthand source audit confirms zero global, `WeakMap`, input-attached, or argument-passed caches.

- satisfied: true

# src/validation/AutoMovieGeometryViolationCollector.ts#AutoMovieGeometryViolationCollector.prototype.unitQuaternion

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns unit-quaternion admission (`|hypotBinary64(x, y, z, w) - 1| <= UNIT_TOLERANCE`, `1e-6`, rejecting nonfinite components) in `src/validation/AutoMovieGeometryViolationCollector.ts` without caller-specific rules. Earlier checks passed across identity, axis rotations, zero, scaled `1.01`, `NaN`, and `Infinity` quaternions in `src/validation/AutoMovieGeometryViolationCollector.test.ts`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied; evaluates `hypotBinary64` in registers with zero allocations on valid unit quaternions and formats a finding only on refusal.
- Shape construction: Reviewed and inapplicable; quaternion norm validator.
- Spatial queries: Reviewed and inapplicable; scalar norm check.
- Coupling: Reviewed and applied via `hypotBinary64` and shared `UNIT_TOLERANCE`.
- Numerical decisions: Reviewed and applied; `hypotBinary64` prevents intermediate squaring overflow/underflow and `Math.abs(NaN - 1) <= UNIT_TOLERANCE` rejects nonfinite components cleanly (`AutoMovieGeometryViolationCollector.test.ts`).
- Approximation: Reviewed and applied; enforces canonical `1e-6` unit-norm tolerance across rotation consumers.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Instance-scoped collector method (`AutoMovieGeometryViolationCollector.test.ts`). Builds no spatial, loft, winding, or skin index, and firsthand source audit confirms zero global, `WeakMap`, input-attached, or argument-passed caches.

- satisfied: true

# src/validation/AutoMovieGeometryViolationCollector.ts#AutoMovieGeometryViolationCollector.prototype.toValidation

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns folding accumulated `items` into separated ordered `errors` and `warnings` (`IAutoMovieConstraintValidation`) in `src/validation/AutoMovieGeometryViolationCollector.ts` without caller-specific rules. Earlier checks verified error/warning partitioning, insertion order, and warning-only `success: true` in `src/validation/AutoMovieGeometryViolationCollector.test.ts`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied; partitions `this.items` in one linear pass preserving exact insertion order within errors and warnings.
- Shape construction: Reviewed and inapplicable; validation summary fold.
- Spatial queries: Reviewed and inapplicable; linear partition.
- Coupling: Reviewed and applied via shared `toValidation`.
- Numerical decisions: Reviewed and inapplicable; exact severity partitioning previously verified in `AutoMovieGeometryViolationCollector.test.ts`.
- Approximation: Reviewed and inapplicable; exact fold.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Instance-scoped fold over `this.items` (`AutoMovieGeometryViolationCollector.test.ts`). Builds no spatial, loft, winding, or skin index, and firsthand source audit confirms zero global, `WeakMap`, input-attached, or argument-passed caches.

- satisfied: true
