# src/geometry/primitive/AutoMovieGeometryAxisDirection.ts#AutoMovieGeometryAxisDirection.project

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[AutoMovieGeometryAxisDirection.project](../../../src/geometry/primitive/AutoMovieGeometryAxisDirection.ts) uses [projectAxisDirection.ts](../../../src/internal/axis-direction/projectAxisDirection.ts) with [public cases](../../../src/geometry/primitive/AutoMovieGeometryAxisDirection.test.ts).

Geometry projects an up vector orthogonally to a unit tangent in `src/internal/axis-direction/projectAxisDirection.ts`. `AutoMovieGeometryAxisDirection.test.ts` checks perpendicularity across five scales. Geometry must verify the revised projection in a passing full suite.

The current changes remain unverified. Independent controls and affected consumer suites remain unverified for this page.

Related assertions appear in `src/geometry/primitive/AutoMovieGeometryAxisDirection.test.ts#projects, normalizes and reflects directions across subnormal, ordinary and extreme scales` and `src/geometry/primitive/AutoMovieGeometryAxisDirection.test.ts#reuses caller-supplied targetNorm, squaredNorm and norm without redundant hypot calls and preserves edit/undo parity`.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: No shape or mass is requested by the initial frame projection. A supplied norm avoids measuring the original vector in the ordinary case.
- Shape construction: A single projection supplies both the perpendicular tuple and its norm. No sweep sections need construction.
- Spatial queries: No additional optimization applies to constant-time vector projection.
- Coupling: The implementation uses closed-form orthogonal projection `up - dot(up, tangent) * tangent`.
- Numerical decisions: `projectAxisDirection.ts` retries with scaled components when the largest magnitude exceeds `MAX_VALUE / 4` or the projected norm is below the normal range. This can recalculate the target norm.
- Approximation: The test checks perpendicularity and unit length after normalization.

`src/geometry/primitive/AutoMovieGeometryAxisDirection.test.ts` compares the ordinary projection with and without norm 13 and counts fewer square roots with the supplied value. Separate extreme inputs exercise rescaling before projection and after a subnormal projection. Each case counts both scaled norms, the optional original norm and any attempt to measure the original normal. Geometry must run the full suite with the changed direction helpers.

Use an independent orthogonal basis to compare the residual vector and its length ratio. With a supplied ordinary norm the calculation needs one length instead of two. Neither branch needs an exact topology predicate.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`projectAxisDirection.ts` uses the supplied length on the ordinary path and can recompute the length after scaling. `AutoMovieGeometryAxisDirection.test.ts` checks the ordinary call after changing and restoring the projection input. Geometry must check the fallback with a supplied norm in the full suite.

Only a changed up vector invalidates its supplied norm. A tangent edit invalidates the projection even if that norm is reusable. Compare both edits and undo with new evaluations.

- satisfied: false

# src/geometry/primitive/AutoMovieGeometryAxisDirection.ts#AutoMovieGeometryAxisDirection.reflect

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[AutoMovieGeometryAxisDirection.reflect](../../../src/geometry/primitive/AutoMovieGeometryAxisDirection.ts) uses [reflectAxisDirection.ts](../../../src/internal/axis-direction/reflectAxisDirection.ts) with [public cases](../../../src/geometry/primitive/AutoMovieGeometryAxisDirection.test.ts).

Geometry reflects a vector using a supplied direction in `src/internal/axis-direction/reflectAxisDirection.ts`. `AutoMovieGeometryAxisDirection.test.ts` checks that a zero direction leaves the input unchanged and that applying the reflection twice restores the vector. Geometry must verify the revised branch selection in a full run.

Related assertions appear in `src/geometry/primitive/AutoMovieGeometryAxisDirection.test.ts#projects, normalizes and reflects directions across subnormal, ordinary and extreme scales` and `src/geometry/primitive/AutoMovieGeometryAxisDirection.test.ts#reuses caller-supplied targetNorm, squaredNorm and norm without redundant hypot calls and preserves edit/undo parity`.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: A Householder step consumes two triples and computes no mesh or mass. `reflectAxisDirection.ts` accepts the squared direction norm computed by the caller.
- Shape construction: One reflected tuple replaces construction and multiplication of a full Householder matrix.
- Spatial queries: No additional optimization applies to constant-time Householder reflection.
- Coupling: The implementation uses closed-form reflection `v - 2 * (dot(v, d) / dot(d, d)) * d`.
- Numerical decisions: A zero direction preserves the input. A tiny squared norm or a direction above the component limit uses a normalized direction.
- Approximation: The sampled involution and dot product errors must be within `1e-12`.

`src/geometry/primitive/AutoMovieGeometryAxisDirection.test.ts` checks two reflections and reversal of the projected component. Passing squared norm 25 gives the same result and requires zero square roots on the ordinary input. Geometry must count dot products to establish the saving, since computing the squared norm directly also needs no square root. Geometry must run the full suite with the changed direction helpers.

Compare the reflected normal and tangent components with a direct Householder matrix. For two vectors sharing an ordinary normal, minimal computes its squared length once instead of twice. No branch certifies a topology sign.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`reflectAxisDirection.ts` uses the supplied squared norm on ordinary inputs. `AutoMovieGeometryAxisDirection.test.ts` repeats the supplied-norm call, but its square-root count cannot detect a repeated dot product. Geometry must measure the latter and run the changed helper in the full suite.

Only the current reflection direction determines the reusable squared length. Change that direction and undo it before comparing both transformed vectors to fresh reflections.

- satisfied: false

# src/geometry/primitive/AutoMovieGeometryAxisDirection.ts#AutoMovieGeometryAxisDirection.unit

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[AutoMovieGeometryAxisDirection.unit](../../../src/geometry/primitive/AutoMovieGeometryAxisDirection.ts) uses [unitAxisDirection.ts](../../../src/internal/axis-direction/unitAxisDirection.ts) with [public cases](../../../src/geometry/primitive/AutoMovieGeometryAxisDirection.test.ts).

Geometry normalizes a direction in `src/internal/axis-direction/unitAxisDirection.ts`. `AutoMovieGeometryAxisDirection.test.ts` checks zero and normalization of projected vectors. Geometry must verify the revised scaling path in a passing full suite.

Related assertions appear in `src/geometry/primitive/AutoMovieGeometryAxisDirection.test.ts#projects, normalizes and reflects directions across subnormal, ordinary and extreme scales` and `src/geometry/primitive/AutoMovieGeometryAxisDirection.test.ts#reuses caller-supplied targetNorm, squaredNorm and norm without redundant hypot calls and preserves edit/undo parity`.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Normalization does not request a shape or mass. `unitAxisDirection.ts` uses the supplied positive norm directly for ordinary magnitudes.
- Shape construction: Scaling three components suffices. Constructing an orthogonal frame would compute two unused axes.
- Spatial queries: No additional optimization applies to constant-time vector normalization.
- Coupling: The implementation uses closed-form component division/rescaling.
- Numerical decisions: A nonpositive norm returns the input. The extreme branch scales by the largest component and evaluates the scaled norm.
- Approximation: The public projection cases check squared length within `1e-12` of one.

`src/geometry/primitive/AutoMovieGeometryAxisDirection.test.ts` compares the result with and without norm 5. It counts zero square roots with that norm and at least one without it. The focused batch passed 25 cases on an earlier working tree. Geometry must run the full suite with the changed direction helpers.

For an ordinary vector the supplied norm eliminates the only square root. Compare scaled directions to an independently normalized vector and verify that zero follows the caller admission path. No exact sign is required.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`unitAxisDirection.ts` directly scales by the reciprocal of an ordinary supplied norm. `AutoMovieGeometryAxisDirection.test.ts` compares this path with measuring the norm. Geometry must verify the fallback and repeated measurements in a passing full suite.

A cached length from a different vector would change the answer. The caller passes the current length directly. Vary magnitude and restore it before comparing with unsupplied norms.

- satisfied: false
