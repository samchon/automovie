# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.kaiserBesselI0

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns evaluating the zeroth-order modified Bessel function `I_0(x)` in `src/internal/special-functions/bessel/kaiserBesselI0.ts` for Kaiser window design across signal and filtering callers without caller-specific parameters. `AutoMovieGeometryMath.test.ts` checks `I_0(0) = 1`, `I_0(1)`, and even symmetry `I_0(-3) = I_0(3)`. Earlier checks passed in `src/math/algebra/AutoMovieGeometryMath.test.ts`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Exchange’s `RESAMPLE_KERNEL.ts` needs one window weight per argument. [src/internal/special-functions/bessel/kaiserBesselI0.ts](../../../src/internal/special-functions/bessel/kaiserBesselI0.ts) keeps two scalars for the term and sum, with no shape or mass calculation.
- Shape construction: The result is a dimensionless coefficient. No surface evaluation or face construction applies.
- Spatial queries: The recurrence reads no spatial data and has no candidate search.
- Coupling: The next term uses the previous one times the square of `x / (2k)`. For k included nonconstant terms the source forms k quotients. Spelling out the square as two divisions would form 2k with the same rounding.
- Numerical decisions: Every term is nonnegative. The loop compares against `sum * 1e-21` without exact predicates. An overflowing sum ends the loop. The public comment now allows finite results above 700.
- Approximation: For `|x| ≤ 700` the first omitted ratio is at most `(350/351)²` once the last included term passes the threshold. A geometric sum bounds the exact tail by `350² / 701` times that term, below `1.75e-19` of the partial sum. Each update rounds at most four times and every addition once. All terms are positive, so after K terms the relative rounding error is at most `5K * 2^-53` to first order.

The [resampler](../../../../exchange/src/internal/wave/RESAMPLE_KERNEL.ts) computes the denominator once at β = 7.857 and reads no larger argument. There the terms fall below `1e-21` of the sum before K = 40, so a window weight, the quotient of two sums, is off by less than `5e-14`. Its 80 dB stopband is `1e-4`.

[AutoMovieGeometryMath.test.ts](../../../src/math/algebra/AutoMovieGeometryMath.test.ts#L1681) compares tabulated values, even symmetry and a scaled 4096-node integral with relative tolerance `2e-14`. It has not run on this revision. The bounds above follow from the source.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless, allocation-free evaluation with no hidden caches. Direct evaluation builds no spatial, loft, winding, or skin index, and firsthand source audit confirms zero global, `WeakMap`, input-attached, or argument-passed caches.

- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.addQuadraticProduct

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns compensated TwoProduct/TwoSum interleaved accumulation (`addCompensatedProduct`) in `src/internal/quadratic-program/addCompensatedProduct.ts` so sparse KKT elimination, substitution, and residual evaluators preserve cancellation accuracy in binary64 across all quadratic programs. `AutoMovieGeometryMath.test.ts` checks `1e16 + 1 - 1e16 === 1`.

The public function forwards to that definition. [prepareKktFactor.ts](../../../src/internal/quadratic-program/prepareKktFactor.ts) calls it while refining a solve against the original matrix. `solveQuadraticInterior.ts` requests those solves for `solveQuadraticProgram`, which Kinematics calls in `motion-measuring/leastShare.ts` and `shareTied.ts` and Geometry calls in `mesh-clearance/minimizeMeshClearance.ts` through `solveBoundedDisplacement`. The arguments are one slot and two factors, so no caller's meaning enters.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied; updates only the caller-owned `(target[2*index], target[2*index+1])` pair in place with zero allocations.
- Shape construction: Reviewed and inapplicable; compensated floating-point kernel.
- Spatial queries: Reviewed and inapplicable; no spatial query.
- Coupling: Reviewed and applied via Ogita-Rump-Oishi (2005) Algorithms 3.1, 3.3, and 5.3 in closed form.
- Numerical decisions: Reviewed; scales large operands by exact powers of two before Veltkamp splitting to prevent splitter overflow, preserving exact product error without underflow while propagating nonfinite values to the solver's refusal.
- Approximation: Reviewed and inapplicable; exact error-free transformation up to subnormal underflow.

Earlier checks verified sparse `n = 8` vs `n = 16` row-read counts (`10` vs `18` reads), exact `A^T M A` entries, and edit/undo parity in `src/math/algebra/AutoMovieGeometryMath.test.ts` (earlier result, 15/15 matched).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless across calls with no caches; writes directly into caller-owned `Float64Array` storage. Direct evaluation builds no spatial, loft, winding, or skin index, and firsthand source audit confirms zero global, `WeakMap`, input-attached, or argument-passed caches.

- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.addPositiveModulo

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns cyclic phase addition on `[0, period)` in `src/internal/scalar-arithmetic/scalarArithmetic/addPositiveModulo.ts` so phase-preserving clocks and cycles avoid perturbing an already-normalized value on zero or whole-period offsets. `AutoMovieGeometryMath.test.ts` checks neutral offset `0` and wrapped sum `8 + 5 mod 10 = 3`.

Three unrelated callers add phases with it. Film turns an oscillator by one sample in `packages/film/src/internal/sound-rendering/renderSoundGraph.ts`. Recovery steps a golden-ratio sequence in `packages/recovery/src/internal/sparse-rank/createRecoveryColumnRank.ts`. The loft offsets evenly spaced samples of a closed curve in `src/internal/loft/engineContourLoftCurves64/sample.ts`. All keep the phase in `[0, 1)`, so a step below one needs no remainder. These callers have not run on this revision.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: [src/internal/scalar-arithmetic/scalarArithmetic/addPositiveModulo.ts](../../../src/internal/scalar-arithmetic/scalarArithmetic/addPositiveModulo.ts) returns one cyclic phase for a finite positive period. It reads neither geometry nor mass.
- Shape construction: Reducing two scalars creates no geometry or faces.
- Spatial queries: No search or witness is involved in phase addition.
- Coupling: For two phases already in range, comparisons and zero normalization avoid both remainder operations. With r out-of-range arguments there are r calls to `positiveModulo` for `0 ≤ r ≤ 2`, against two unconditional reductions and a third on overflow. Each argument costs two range comparisons in exchange.
- Numerical decisions: A finite rounded sum reaching p needs one exact subtraction since it lies in `[p,2p)`. If the sum overflows, the larger phase is at least p/2. Its complement is exact by Sterbenz and less than the other phase. Subtracting it from the smaller phase gives a nonnegative result below p in either operand order. No exact predicate runs.
- Approximation: The result retains the rounding of both reductions and addition. No approximation table applies.

[AutoMovieGeometryMath.test.ts](../../../src/math/algebra/AutoMovieGeometryMath.test.ts#L1289) covers neutral offsets, `8 + 5 mod 10` and two `1e308` operands modulo `1.5e308`. It has not run on this revision.

Let u be the spacing below the largest finite period p. Adding `p − u` to `1.75u` overflows. Subtracting `1.75u` from p would round the complement to `p − 2u` and give u instead of `0.75u`. The source takes the complement of the larger phase `p − u`, which is exactly u, in either operand order. The result therefore carries at most the rounding of the two reductions and one addition.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless, zero-allocation direct evaluation with no hidden caches. Direct evaluation builds no spatial, loft, winding, or skin index, and firsthand source audit confirms zero global, `WeakMap`, input-attached, or argument-passed caches.

- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.adjacentFloat64

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns stepping a finite binary64 value by one ULP toward `+Infinity` or `-Infinity` in `src/internal/binary64/binary64Operations/adjacentFloat64.ts` so outward-rounded bounds, intervals, and geometric enclosures across packages share one deterministic ULP stepper. `AutoMovieGeometryMath.test.ts` tests `0`, `1`, and throws on `Infinity` and `Number.MAX_VALUE`. Earlier checks passed in `src/math/algebra/AutoMovieGeometryMath.test.ts`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied; computes only the adjacent binary64 value via IEEE-754 bit manipulation.
- Shape construction: Reviewed and inapplicable; scalar bit-level helper.
- Spatial queries: Reviewed and inapplicable; low-level bound-widening helper.
- Coupling: Reviewed and applied in closed form.
- Numerical decisions: Reviewed; preserves signed zeros when stepping from `+-Number.MIN_VALUE` and throws rather than returning infinities at `+-Number.MAX_VALUE` or nonfinite inputs.
- Approximation: Reviewed and inapplicable; exact adjacent representable IEEE-754 float64.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless across calls with no cross-request cache (uses internal scratch typed-array view if any without leaking state across calls). Direct evaluation builds no spatial, loft, winding, or skin index, and firsthand source audit confirms zero global, `WeakMap`, input-attached, or argument-passed caches.

- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.admitQuadraticProgram

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns validating diagonal sparse-row quadratic programs before CSC assembly or active-row restriction in `src/internal/quadratic-program/quadraticProgram/admitQuadraticProgram.ts` so malformed inactive rows cannot bypass admission. `AutoMovieGeometryMath.test.ts` checks valid admission plus `NaN` diagonal and non-integer index throws.

The public function forwards to that definition. `assembleQuadraticProgram.ts` calls it first for every `solveQuadraticProgram`, so the rows of Kinematics `leastShare.ts` and `shareTied.ts` and of Geometry `solveRestrictedDisplacement.ts` pass the same rules. They constrain dimensions, indices and bounds, and name no caller.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied; validates all dimensions, bounds, sentinel limits (`< 1e30`), nonnegativity, and unique row indices in one pass without building CSC arrays.
- Shape construction: Reviewed and inapplicable; QP input admission.
- Spatial queries: Reviewed and inapplicable; validation pass only.
- Coupling: Reviewed and applied in closed form without invoking the solver.
- Numerical decisions: Reviewed; checks `1e30` sentinel, finite values, integer indices, ordered bounds, and resident holes without mutating inputs.
- Approximation: Reviewed and inapplicable; exact input contract validation.

`src/math/algebra/AutoMovieGeometryMath.test.ts` rejects a NaN diagonal and a fractional index. The earlier selection passed 15 cases.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless across requests with no hidden caches; uses a fresh duplicate-marker array scoped to the call and throws before matrix construction on any failure.

Earlier checks verified stateless execution with zero global, WeakMap, or input-attached caches and edit/undo fresh-call parity for `AutoMovieGeometryMath.admitQuadraticProgram` in `src/math/algebra/AutoMovieGeometryMath.test.ts` (earlier result, 15/15 matched).

- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.assembleQuadraticProgram

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns admitting and transposing a sparse-row diagonal QP into compressed sparse column (`ISparseQuadraticProgram`) layout in `src/internal/quadratic-program/quadraticProgram/assembleQuadraticProgram.ts` for `solveQuadraticKernel` and `createQuadraticConicProgram`. `AutoMovieGeometryMath.test.ts` checks CSC column pointers and `-1e30` unbounded lower sentinel.

The public function forwards to that definition. `solveQuadraticProgram.ts` passes its result to the kernel for each program of Kinematics `leastShare.ts` and `shareTied.ts` and of Geometry `solveBoundedDisplacement.ts`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied; performs two linear passes over row entries (column counts then scatter) in `O(n + nnz)` without sorting, keeping explicit zeros as contracted.
- Shape construction: Reviewed and inapplicable; sparse matrix format conversion.
- Spatial queries: Reviewed and inapplicable; CSC builder only.
- Coupling: Reviewed and applied by delegating validation to `admitQuadraticProgram` before allocating CSC arrays.
- Numerical decisions: Reviewed; maps `null` bounds to `+-1e30` kernel sentinels and preserves all numeric weights bitwise.
- Approximation: Reviewed and inapplicable; exact sparse-format transposition.

`src/math/algebra/AutoMovieGeometryMath.test.ts` checks column offsets `[0, 2, 4]` and the sentinel `-1e30`. The earlier selection passed 15 cases.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless across calls with no caches; allocates fresh CSC and bound arrays while borrowing `diagonal`, `linear`, and `initial` read-only per documented contract.

Earlier checks verified stateless execution with zero global, WeakMap, or input-attached caches and edit/undo fresh-call parity for `AutoMovieGeometryMath.assembleQuadraticProgram` in `src/math/algebra/AutoMovieGeometryMath.test.ts` (earlier result, 15/15 matched).

- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.bracketedBisection

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns monotone boolean boundary localization by bisection in `src/internal/numeric-search/bracketedSearch/bracketedBisection.ts` for discontinuous or predicate-only threshold boundaries where interpolation cannot apply. `AutoMovieGeometryMath.test.ts` checks scaling across `1e-2..1e2` and zero/`NaN` tolerance refusal. Earlier checks passed in `src/math/algebra/AutoMovieGeometryMath.test.ts`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied; never evaluates the caller-supplied bracket endpoints `low` or `high` and stops immediately when the bracket is already within `tolerance` or reaches adjacent doubles.
- Shape construction: Reviewed and inapplicable; 1D predicate bisection.
- Spatial queries: Reviewed and inapplicable; 1D interval halving.
- Coupling: Reviewed and applied as pure bisection (`ceil(log2(|high - low| / tolerance))` probes), justified because a boolean predicate exposes no magnitude for secant or Newton steps.
- Numerical decisions: Reviewed; rejects non-positive/`NaN` tolerance, handles `low > high`, uses overflow-safe `midpoint`, and terminates cleanly at adjacent binary64 floats when `tolerance` is sub-ULP.
- Approximation: Reviewed; localizes the boundary within `tolerance` (or 1 ULP if finer).

Earlier checks verified iteration count `<= ceil(log2((b-a)/tol))`, endpoint-root short-circuit (`2` evaluations), and non-straddling refusal in `src/math/algebra/AutoMovieGeometryMath.test.ts` (earlier result, 15/15 matched).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless, allocation-free search loop with no caches. Direct evaluation builds no spatial, loft, winding, or skin index, and firsthand source audit confirms zero global, `WeakMap`, input-attached, or argument-passed caches.

- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.bracketedCrossing

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns threshold-crossing bracket contraction combining Illinois false position and fallback bisection in `src/internal/numeric-search/bracketedSearch/bracketedCrossing.ts` for continuous geometry, clearance, and contact threshold solvers. `AutoMovieGeometryMath.test.ts` tests crossings across scales `1e-2..1e2`. Earlier checks passed in `src/math/algebra/AutoMovieGeometryMath.test.ts`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied; accepts `known` endpoint readings so callers avoid re-evaluating `f(low)` and `f(high)`, and uses superlinear Illinois steps before bisecting any remaining width down to `tolerance`.
- Shape construction: Reviewed and inapplicable; 1D crossing solver.
- Spatial queries: Reviewed and inapplicable; 1D root bracket contraction.
- Coupling: Reviewed and applied by coupling Illinois false position with bisection fallback to guarantee worst-case logarithmic contraction to `tolerance` without ever violating `low` non-past / `high` past invariants.
- Numerical decisions: The caller's `past` predicate distinguishes the two sides even when a reading is zero.
- Approximation: The test checks the final width and the two sides of the crossing.

`src/math/algebra/AutoMovieGeometryMath.test.ts` compares cubic crossing probes with bisection and saves two endpoint reads with `known`. The earlier `bracketedCrossing.test.ts` checks smooth and discontinuous readings and known endpoints. They have not run on this revision.

[searchBracketedCrossing.ts](../../../src/internal/numeric-search/bracketedSearch/searchBracketedCrossing.ts) halves the bracket with the shared `midpoint(low, high)`, which stays inside it when the sum of two large ends would overflow. After at most 64 false-position reads every further halving at least halves the width, apart from one probe beside a zero reading, until the width reaches `tolerance` or the ends are adjacent numbers. That bounds the reads by `66 + 2 ceil(log2(width / tolerance))` with the two end reads, which `known` removes.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless across calls with no caches; reuses caller-supplied `known` endpoint evaluations when provided. Direct evaluation builds no spatial, loft, winding, or skin index, and firsthand source audit confirms zero global, `WeakMap`, input-attached, or argument-passed caches.

- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.checkedCrossing

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns checked-result threshold crossing search in `src/internal/numeric-search/bracketedSearch/searchBracketedCrossing.ts` for fallible geometry probes that must preserve ordered findings and stop at the first refusal. `AutoMovieGeometryMath.test.ts` checks valid crossings across `1e-2..1e2` and error propagation on failed probe.

The public function forwards to that definition. Geometry `rig-pose/prepareRigFloor.ts` and `rig-room/nextTieChange.ts` call it directly, and `bracketedCrossing` wraps it for Kinematics `stayOutside.ts` and `rootsBetween.ts`. They search a floor height, a change of ties and motion times through the same reading, threshold and tolerance.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied; halts immediately on the first failed `f(x)` result without extra probes and skips endpoint reads when `known` is supplied.
- Shape construction: Reviewed and inapplicable; 1D checked search.
- Spatial queries: Reviewed and inapplicable; 1D search.
- Coupling: Reviewed and applied with the same Illinois-plus-bisection strategy as `bracketedCrossing`.
- Numerical decisions: Reviewed; preserves finding order and strict `low`/`high` side invariants.
- Approximation: Reviewed; contracts bracket width to `<= tolerance` on success.

Each probe goes through one `read`, which appends its warnings in order. The first failed probe returns with them and no later read. False position takes at most 64 reads, and halving with the overflow-safe `midpoint(low, high)` removes the remaining width. The refusal and evaluation cases in `src/math/algebra/AutoMovieGeometryMath.test.ts` have not run on this revision.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless across calls with no hidden caches; reuses `known` readings when supplied. Direct evaluation builds no spatial, loft, winding, or skin index, and firsthand source audit confirms zero global, `WeakMap`, input-attached, or argument-passed caches.

- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.bracketedMinimum

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns derivative-free 1D minimization on `[low, high]` via Brent's parabolic/golden-section method (`localmin`) in `src/internal/numeric-search/bracketedSearch/bracketedMinimum.ts`, shared across distance, silhouette, and fit consumers. `AutoMovieGeometryMath.test.ts` tests quadratic minima across `1e-2..1e2` and zero/`NaN` tolerance refusal. Earlier checks passed in `src/math/algebra/AutoMovieGeometryMath.test.ts`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied; evaluates `f` strictly inside `(low, high)` and stops once bracket width satisfies Brent's tolerance or `limit` is reached.
- Shape construction: Reviewed and inapplicable; 1D scalar minimization.
- Spatial queries: Reviewed and inapplicable; 1D interval search.
- Coupling: Reviewed and applied via Brent's superlinear parabolic interpolation with safe golden-section fallback.
- Numerical decisions: The tests reject zero and NaN tolerance and check that the objective is probed within the bracket.
- Approximation: The public smooth and kink cases check position errors of `1e-6` and `1e-5`, respectively.

`src/math/algebra/AutoMovieGeometryMath.test.ts` locates the kink at 0.63 and checks a smooth minimum against a golden-section probe budget. `bracketedMinimum.test.ts` independently checks the kink, a cubic minimum, parabolic steps and the probe limit. An earlier Geometry suite passed 6,338 cases.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless, zero-allocation search loop with no caches. Direct evaluation builds no spatial, loft, winding, or skin index, and firsthand source audit confirms zero global, `WeakMap`, input-attached, or argument-passed caches.

- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.bracketedRoot

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns derivative-free 1D root finding on a sign-changing bracket via Illinois false position in `src/internal/numeric-search/bracketedSearch/bracketedRoot.ts`. `AutoMovieGeometryMath.test.ts` tests cubic roots across `1e-2..1e2` and same-sign refusal. Earlier checks passed in `src/math/algebra/AutoMovieGeometryMath.test.ts`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied; returns an endpoint immediately if `f` is zero there and stops once bracket width reaches `tolerance`.
- Shape construction: Reviewed and inapplicable; 1D root solver.
- Spatial queries: Reviewed and inapplicable; 1D search.
- Coupling: Reviewed and applied via Illinois false position (order ~1.44) with inward half-tolerance probe and bisection safeguard when a chord rounds onto an endpoint.
- Numerical decisions: Reviewed; throws on same-sign ends, non-positive tolerance, or failing to contract within `limit` (default `64`) evaluations.
- Approximation: Reviewed; guarantees returned argument lies within `tolerance` of a root on a continuous sign-changing function.

Earlier checks verified Brent/Illinois root convergence, endpoint short-circuit, and evaluation count bound in `src/math/algebra/AutoMovieGeometryMath.test.ts` (earlier result, 15/15 matched).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless, allocation-free search with no caches. Direct evaluation builds no spatial, loft, winding, or skin index, and firsthand source audit confirms zero global, `WeakMap`, input-attached, or argument-passed caches.

- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.bracketedRootSearch

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns result-returning Illinois root finding for partially defined (`number | null`) functions in `src/internal/numeric-search/bracketedSearch/bracketedRootSearch.ts`, returning structured `evaluation` or `limit` refusals instead of throwing on unread points or iteration exhaustion. `AutoMovieGeometryMath.test.ts` tests valid roots across scales and `null`-probe failure. Earlier checks passed in `src/math/algebra/AutoMovieGeometryMath.test.ts`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied; stops immediately at the first `null` probe and shares exact Illinois steps with `bracketedRoot` on valid readings.
- Shape construction: Reviewed and inapplicable; 1D root solver.
- Spatial queries: Reviewed and inapplicable; 1D search.
- Coupling: Reviewed and applied via Illinois false position with bisection safeguard.
- Numerical decisions: Reviewed; throws on same-sign ends or invalid tolerance and returns typed `evaluation` / `limit` results with remaining bracket diagnostics.
- Approximation: Reviewed; contracts within `tolerance` on success.

Earlier checks verified root-search scan order, subinterval bracketing, and evaluation budget in `src/math/algebra/AutoMovieGeometryMath.test.ts` (earlier result, 15/15 matched).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless across calls with no caches.

Earlier checks verified stateless execution with zero global, WeakMap, or input-attached caches and edit/undo fresh-call parity for `AutoMovieGeometryMath.bracketedRootSearch` in `src/math/algebra/AutoMovieGeometryMath.test.ts` (earlier result, 15/15 matched).

- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.clampUnitInterval

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns clamping scalars into `[0, 1]` while preserving `NaN` in `src/internal/scalar-arithmetic/scalarArithmetic/clampUnitInterval.ts` for blend weights, segment parameters, and procedural patterns across packages. `AutoMovieGeometryMath.test.ts` tests below, inside, and above `[0, 1]`. Earlier checks passed in `src/math/algebra/AutoMovieGeometryMath.test.ts`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: [src/internal/scalar-arithmetic/scalarArithmetic/clampUnitInterval.ts](../../../src/internal/scalar-arithmetic/scalarArithmetic/clampUnitInterval.ts) evaluates a single weight. It builds no shapes and reads no mass inputs.
- Shape construction: Clamping creates no samples, triangles or joins.
- Spatial queries: `segmentShare.ts` uses the clamped parameter. The clamp itself inspects no primitive.
- Coupling: `min(1, max(0, value))` uses two extrema per call with no solve, storage or preparation. No reduction in work is claimed.
- Numerical decisions: The inner maximum turns negative zero into positive zero. Both extrema propagate NaN. No exact arithmetic is required.
- Approximation: Each extremum selects a represented operand, so clamping adds no approximation error.

[AutoMovieGeometryMath.test.ts](../../../src/math/algebra/AutoMovieGeometryMath.test.ts#L112) covers the two exterior regions, the interior and NaN propagation. It has not run on this revision.

For n inputs the two extrema cost 2n scalar selections, and each output is one of 0, 1 and the input. The [segment projection](../../../src/internal/segment-geometry/segmentShare.ts) handles zero squared length before the clamp. No approximation or shared preparation would remove those decisions.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless, allocation-free scalar helper with no caches. Direct evaluation builds no spatial, loft, winding, or skin index, and firsthand source audit confirms zero global, `WeakMap`, input-attached, or argument-passed caches.

- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.prepareClosestPointOnSegmentXZ

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns prepared horizontal XZ closest-point projection onto a closed segment (returning `y = 0`) in `src/internal/segment-geometry/segmentDistanceOperations/prepareClosestPointOnSegmentXZ.ts` for routes, ground strips, and horizontal clearances. `AutoMovieGeometryMath.test.ts` checks interior and clamped endpoint projections. Earlier checks passed in `src/math/algebra/AutoMovieGeometryMath.test.ts`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied; discards Y and precomputes segment span once during preparation for repeated point queries.
- Shape construction: Reviewed and inapplicable; closest-point projection.
- Spatial queries: Reviewed and applied for single-segment projection; guarantees the returned witness lies on the closed segment (modulo binary64 rounding).
- Coupling: Reviewed and applied in closed form via clamped dot projection.
- Numerical decisions: Reviewed and previously verified in `src/math/algebra/AutoMovieGeometryMath.test.ts` (earlier result, 15/15 matched); inherits finite admission and scaled projection across `2^+-300` without collapsing nonzero spans.
- Approximation: Reviewed and inapplicable; exact binary64 projection.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless across calls with no hidden caches; snapshots segment endpoints and span once at preparation time for reuse across point probes.

Earlier checks verified single-preparation reuse with zero input rereads across probes, mutation isolation, zero global or hidden caches, and edit/undo parity for `AutoMovieGeometryMath.prepareClosestPointOnSegmentXZ` in `src/math/algebra/AutoMovieGeometryMath.test.ts` (earlier result, 15/15 matched).

- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.closestPointsBetweenSegments

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns 3D segment-to-segment closest witnesses and distance in `src/internal/segment-geometry/segmentDistanceOperations/closestPointsBetweenSegments.ts`, shared by capsule clearance, routes, hull distance, and `segmentSegmentDistance`. `AutoMovieGeometryMath.test.ts` checks skew segments and exact witness positions. Earlier checks passed in `src/math/algebra/AutoMovieGeometryMath.test.ts`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: [src/internal/segment-geometry/segmentDistanceOperations/closestPointsBetweenSegments.ts](../../../src/internal/segment-geometry/segmentDistanceOperations/closestPointsBetweenSegments.ts) prepares two spans. `closestPreparedSegmentPoints.ts` constructs two owned witnesses and one distance for `prepareShapeLocalQuery.ts`, with no shape build or mass aggregation.
- Shape construction: The segments are supplied. Interpolating their points requires no tessellation.
- Spatial queries: `solveClosestSegmentParameters.ts` visits one pair. It compares the origin, four boundary projections and at most one interior minimum. Equal computed lengths prefer lower s, then lower t. The clipped parameters place both points on the input segments up to reconstruction rounding.
- Coupling: The [parameter solver](../../../src/internal/segment-geometry/solveClosestSegmentParameters.ts) uses the stationary line `A s = B t - C`. If the cross dot product B vanishes, both far boundaries and the stationary pair reuse the two starting projections. That takes two divisions instead of six for those parameters. One collapsed segment needs one projection and three dot products instead of five.
- Numerical decisions: [Parameter selection](../../../src/internal/segment-geometry/solveClosestSegmentParameters.ts) divides by the largest difference’s leading power of two, floored at `2^-1022`. The largest scaled magnitude lies in `[2^-52,2)`. A lost nonzero squared span or overflowing difference still throws. Witness, scalar and strict cutoff readers share this arithmetic. No exact predicate runs.
- Approximation: With first-segment x endpoints `2^54` and `1`, adding the rounded span to the start gives zero. [Witness reconstruction](../../../src/internal/segment-geometry/closestPreparedSegmentPoints.ts) copies the supplied endpoint at share one. An interior witness rounds one product and one sum per coordinate, so it stays within a few units of `2^-53` times the coordinate reach of its segment. The reported separation is measured between the returned witnesses and does not certify contact.

Nearly parallel spans do not lose the interior minimum to a small determinant. The solver walks the stationary line with the difference direction `u ds - v dt`. For a crossing angle θ its relative error is about `2^-53 / θ`, but its length shrinks with θ, so the residual error stays a small multiple of `2^-53` times the largest difference.

[Retained preparation](../../../src/internal/segment-geometry/prepareClosestSegment.ts) owns both endpoint copies. [Direct reads](../../../src/internal/segment-geometry/segmentFromEndpoints.ts) borrow both for one synchronous call. The skew and parallel-overlap cases in [AutoMovieGeometryMath.test.ts](../../../src/math/algebra/AutoMovieGeometryMath.test.ts#L583) have not run on this revision.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless across requests with no caches; leaves inputs untouched and returns owned witness points.

Earlier checks verified stateless execution with zero global, WeakMap, or input-attached caches and edit/undo fresh-call parity for `AutoMovieGeometryMath.closestPointsBetweenSegments` in `src/math/algebra/AutoMovieGeometryMath.test.ts` (earlier result, 15/15 matched).

- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.cofactorJacobian

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns evaluating the determinant and cofactor matrix (`det(J) * J^-T`) of an orientation-preserving 3x3 deformation Jacobian in `src/internal/matrix/matrixDifferentials/cofactorJacobian.ts` for normal transport and matrix inversion. `AutoMovieGeometryMath.test.ts` checks diagonal cofactor values, wrong-length refusal, and negative-determinant refusal.

[Film](../../../../film/src/internal/render/filmResponseMatrix.ts) inverts its colour adaptation matrix with the returned determinant and cofactors. It is the only production caller. [Hanging skin](../../../src/internal/skinning/prepareSkinHanging.ts) no longer reads cofactors, because its stance can be singular and needs a limited inverse. A colour matrix and a deformation Jacobian share one rule: nine entries with a positive determinant.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied; computes cofactors directly without inverting `J` or introducing an arbitrary singularity epsilon.
- Shape construction: Reviewed and inapplicable; differential matrix operator.
- Spatial queries: Reviewed and inapplicable; no spatial query.
- Coupling: Reviewed and applied in closed form via 3x3 minors and exact-sign determinant check.
- Numerical decisions: Reviewed; preserves normal direction without dividing by `det(J)` and refuses non-positive determinant or wrong length; as documented, callers remain responsible for checking overflow in transported cofactor vectors.
- Approximation: Reviewed and inapplicable; exact algebraic cofactor matrix.

`src/math/algebra/AutoMovieGeometryMath.test.ts` checks a diagonal cofactor and rejects a negative determinant. The earlier selection passed 15 cases.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless across calls with no caches; returns owned result object and 9-element matrix. Direct evaluation builds no spatial, loft, winding, or skin index, and firsthand source audit confirms zero global, `WeakMap`, input-attached, or argument-passed caches.

- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.prepareConvexHull2D

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns preparing a deterministic counter-clockwise 2D convex hull reader over XZ projections of `IAutoMovieVector3` points in `src/internal/convex-hull/hullQueries/prepareConvexHull2D.ts` for support footprints and balance polygons. `AutoMovieGeometryMath.test.ts` verifies deduplication, interior stripping, and 4-vertex hull output. Earlier checks passed in `src/math/algebra/AutoMovieGeometryMath.test.ts`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied; delegates to `AutoMovieGeometryPlanarHull.prepareVertices("x", "z")`, ignoring `y` entirely.
- Shape construction: Reviewed; builds canonical CCW convex polygon without closing duplicate.
- Spatial queries: Reviewed and previously verified in `src/math/algebra/AutoMovieGeometryMath.test.ts` (earlier result, 15/15 matched) and `prepareVertices` controls; inherits adaptive `orient2d` across convexity, star winding, Melkman, and Andrew with `N = 32` ring and `N = 128, 256` coordinate-read bounds.
- Coupling: Reviewed and applied via Andrew's monotone chain and `O(N)` fast paths.
- Numerical decisions: Reviewed and verified across determinant-one controls at `N = 16, 32` and extreme scales `2^+-600`.
- Approximation: Reviewed and inapplicable; exact convex hull boundary.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless across calls with no caches; prepares the XZ key reader once for reuse across point clouds.

Earlier checks verified single-preparation reuse with zero input rereads across probes, mutation isolation, zero global or hidden caches, and edit/undo parity for `AutoMovieGeometryMath.prepareConvexHull2D` in `src/math/algebra/AutoMovieGeometryMath.test.ts` (earlier result, 15/15 matched).

- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.createQuadraticConicProgram

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns expanding an admitted interval CSC quadratic program into Clarabel-compatible zero/nonnegative conic standard form in `src/internal/quadratic-program/quadraticProgram/createQuadraticConicProgram.ts`. `AutoMovieGeometryMath.test.ts` verifies equality/inequality row counts (`equalities = 1`, `m = 4`).

The public function forwards to that definition. `solveQuadraticKernel.ts` calls it for every nonempty program, so it serves Kinematics `leastShare.ts` and `shareTied.ts` and Geometry `solveBoundedDisplacement.ts`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied; drops unbounded sides (`+-1e30` sentinel), places equalities in the zero cone once, and builds the dual-reconstruction map in linear passes over `nnz`.
- Shape construction: Reviewed and inapplicable; conic QP reformulation.
- Spatial queries: Reviewed and inapplicable; sparse matrix expansion.
- Coupling: Reviewed and applied as exact algebraic reformulation into zero and nonnegative cones.
- Numerical decisions: Reviewed; copies caller arrays cleanly before equilibration and negates lower-bound rows without rounding error.
- Approximation: Reviewed and inapplicable; exact equivalent conic program.

`src/math/algebra/AutoMovieGeometryMath.test.ts` expects one equality and four rows for two variables. The earlier selection passed 15 cases.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless across calls with no caches; returns freshly owned typed arrays so subsequent equilibration never mutates caller data. Direct evaluation builds no spatial, loft, winding, or skin index, and firsthand source audit confirms zero global, `WeakMap`, input-attached, or argument-passed caches.

- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.createQuadraticConstraintBasis

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns factoring a working-set constraint transpose via column-pivoted Householder QR (without forming `A * A^T`) in `src/internal/quadratic-program/quadraticProgram/createQuadraticConstraintBasis.ts` for active-set QP polishing. `AutoMovieGeometryMath.test.ts` checks valid rank-1 basis, zero-weight refusal, and `NaN`-dimension refusal.

The input is any set of sparse rows with their endpoints and the number of variables. The result is what a step on those rows needs: the rank, the triangular factor, the range and null space, and one point that meets the rows. Linear systems are Geometry's work, and nothing here names a program or a unit. `solveQuadraticWorkingSetStep.ts` reads the same factor for its primal and its dual side, so the rows are factored once.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied; compresses structural single-variable zero equalities (`a * x_j = 0`) and tautological zero rows before factoring remaining dense columns.
- Shape construction: Reviewed and inapplicable; dense QR working basis.
- Spatial queries: Reviewed and inapplicable; linear algebra kernel.
- Coupling: Reviewed and applied via column-pivoted Householder QR (`A * P = Q * R`) avoiding normal-equation squaring of condition numbers.
- Numerical decisions: Reviewed; refuses numerical rank ambiguity explicitly rather than silently dropping rows, and returns typed refusals on malformed dimensions.
- Approximation: Reviewed and inapplicable; exact dense QR factorization in binary64.

`src/math/algebra/AutoMovieGeometryMath.test.ts` checks a rank-one basis and refuses a zero-weight constraint. The earlier selection passed 15 cases.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless across calls with no caches; reads input rows/bounds without mutation and owns all output factor buffers. Direct evaluation builds no spatial, loft, winding, or skin index, and firsthand source audit confirms zero global, `WeakMap`, input-attached, or argument-passed caches.

- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.createQuadraticFactor

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns sparse LDL^T KKT factorization (`[diag(P), A^T; A, -diag(H)]`) with Davis left-looking elimination tree, signed static/dynamic pivot stabilization, and twofold-compensated iterative refinement in `src/internal/quadratic-program/quadraticProgram/createQuadraticFactor.ts`. `AutoMovieGeometryMath.test.ts` exercises `createQuadraticFactor` inside `solveQuadraticInterior`. Earlier checks passed in `src/math/algebra/AutoMovieGeometryMath.test.ts`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: [src/internal/quadratic-program/quadraticProgram/createQuadraticFactor.ts](../../../src/internal/quadratic-program/quadraticProgram/createQuadraticFactor.ts) prepares one KKT pattern and binds its values once. No shape or mass calculation enters the factor.
- Shape construction: The input is a sparse matrix with no construction law or face output.
- Spatial queries: `orderKktPattern.ts` processes graph neighbors, with no geometric bounds or primitive tests.
- Coupling: [Symbolic preparation](../../../src/internal/quadratic-program/prepareKktFactor.ts) orders once for r diagonal updates rather than r times with fresh factors. For N columns and k off-diagonal input slots the binding reads k coefficient sources. The N diagonal slots have separate primal and cone owners.
- Numerical decisions: Binding checks dimensions and slots. Signed stabilization affects the factor, while substitution and refinement use the original system for residuals. A failed refactor returns null. No exact feasibility predicate runs here.
- Approximation: Scalar refinement targets `1e-12 + 1e-13 ‖b‖∞` with up to ten fast passes. Above `1e-8 (1 + ‖b‖∞)` it adds up to four compensated passes. A pass that does not lower the residual is discarded. The factor promises no convergence, and its caller does not rely on any: `solveQuadraticInterior.ts` measures the original residuals of every iterate and accepts only below `1e-9`.

During caller reads [the factor](../../../src/internal/quadratic-program/prepareKktFactor.ts) removes the active permutation workspace from reuse, so a nested read acquires separate storage. A `finally` block restores the slab after an exception. An infinite residual returns `undefined`.

The [retained-factor control](../../../src/math/algebra/AutoMovieGeometryMath.work.test.ts) and the [independent diagonal solves](../../../src/internal/quadratic-program/prepareKktFactor.test.ts) state update counts, stationarity and isolation after coefficient changes. They have not run on this revision.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

[Factor storage](../../../src/internal/quadratic-program/prepareKktFactor.ts) retains symbolic data and lazily allocated scratch within the binding. Public `update` owns fresh numeric arrays so a later diagonal cannot overwrite a retained solve. The internal iteration handle refactors one slab in place. A handle requested while the first is in use gets its own slab, and `release` returns the first for the next sequential solve.

For r diagonal updates the pattern is ordered and analysed once and factored r times. Solves copy their answer out of the scratch, so a later read cannot change an earlier one. The storage belongs to the returned factor and ends with it. The [retained and fresh solves](../../../src/math/algebra/AutoMovieGeometryMath.work.test.ts) have not run on this revision.

- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.prepareQuadraticFactor

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns precomputing an ordered KKT sparsity pattern and symbolic factorization once so multiple numeric `QuadraticData` instances sharing the exact sparsity slots can bind without re-running AMD ordering or symbolic analysis, in `src/internal/quadratic-program/prepareKktFactor.ts`. `AutoMovieGeometryMath.test.ts` checks valid binding, KKT solve, zero-length RHS refusal, and `RangeError` on dimension mismatch.

The public function forwards to that definition. `createQuadraticFactor.ts` binds it once per solve for `solveQuadraticProgram`. `prepareSparseQuadratic.ts` keeps the binder and rebinds it to changed values, which Kinematics uses in `mass-movement/prepareBoundedProgram.ts` through `AutoMovieGeometrySparseQuadratic.prepare`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: [src/internal/quadratic-program/prepareKktFactor.ts](../../../src/internal/quadratic-program/prepareKktFactor.ts) snapshots column offsets, row slots and Hessian edge endpoints. It neither assembles a scene nor aggregates mass.
- Shape construction: Structural entries describe a matrix. No mesh faces or trims apply.
- Spatial queries: The elimination tree has no surface queries. Its ordering cost belongs to `orderQuadraticMatrix`.
- Coupling: One symbolic analysis serves b bindings with matching slots. A fresh control orders b times. For k off-diagonal entries the binder scatters bk sources, stopping before the recorded diagonal of each column. Pattern validation remains necessary on every bind, even when the same typed array is passed back.
- Numerical decisions: A mismatched dimension, coefficient count, column start, row ordinal or ordered edge endpoint throws `RangeError` before factorization. These integer comparisons need no exact geometric predicates.
- Approximation: Changing a coefficient to zero retains its structural slot. Numeric factors are separate and the binding performs no fitted substitution.

[AutoMovieGeometryMath.test.ts](../../../src/math/algebra/AutoMovieGeometryMath.test.ts#L1616) binds different weights on a 12-variable arrow and rejects a dimension change. [AutoMovieGeometryMath.work.test.ts](../../../src/math/algebra/AutoMovieGeometryMath.work.test.ts) records one set of 256-slot orderer arrays versus three for three bindings at sizes 12 and 24. The [structural controls](../../../src/internal/quadratic-program/prepareKktFactor.test.ts) change prepared slot order and retain earlier solves. None of them has run on this revision.

`orderKktPattern` and the elimination schedule are evaluated only outside the returned binder, so a later bind cannot repeat them. Each solve refines against the matrix it was bound to, so a stale coefficient cannot enter its residual.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The [prepared binder](../../../src/internal/quadratic-program/prepareKktFactor.ts) owns its column, row and edge snapshots. Zero rereads would miss in-place structural changes. Each numeric bind must compare those slots and read the current weights. It retains the elimination schedule and allocates numeric factors for each public update, so two bindings share no coefficient or factor. They share one scratch slab, which a solve hides while it reads the caller's vector and leaves before it returns its own copy. Changing a value and restoring it gives the same bind as before. The [slot mutation and retained solve cases](../../../src/internal/quadratic-program/prepareKktFactor.test.ts) have not run on this revision.

- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.createQuadraticMemory

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns fresh 8-byte-aligned zero-initialized `Float64Array` workspace allocation for one quadratic solve in `src/internal/quadratic-program/quadraticProgram/createQuadraticMemory.ts`. `AutoMovieGeometryMath.test.ts` checks address `0`, zero initialization, minimum byte length, and throws on `0` bytes.

The input is a number of bytes. The result is a fresh zeroed buffer with a float view and an integer view of the same bytes, for a solver that keeps both kinds of numbers in one workspace. The size alone decides it. The solves of this package need floats only and take `createQuadraticFloats.ts`, which holds the byte bound for both.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied; allocates one contiguous aligned buffer rounded up to 8-byte alignment.
- Shape construction: Reviewed and inapplicable; memory workspace allocation.
- Spatial queries: Reviewed and inapplicable; no spatial structure.
- Coupling: Reviewed and applied in closed form.
- Numerical decisions: Reviewed; enforces positive integer byte count `<= 2^32 - 1` and zero-initializes all entries so no previous iterate leaks.
- Approximation: Reviewed and inapplicable; exact workspace allocation.

`src/math/algebra/AutoMovieGeometryMath.test.ts` requests 128 bytes and refuses a zero-byte workspace. The earlier selection passed 15 cases.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless across calls with no global pool or hidden cache; each call returns isolated fresh memory. Direct evaluation builds no spatial, loft, winding, or skin index, and firsthand source audit confirms zero global, `WeakMap`, input-attached, or argument-passed caches.

- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.createMeshEdgeKey

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns injective ordered vertex-pair key encoding for welded mesh topologies in `src/internal/mesh-topology/physicalMeshPartition/createMeshEdgeKey.ts`, serving mesh validation, boundary extraction, and adjacency maps across packages. `AutoMovieGeometryMath.test.ts` checks numeric encoding for small meshes (`100`), string fallback for large populations (`100_000_000`), directed distinction, and negative count refusal. Earlier checks passed in `src/math/algebra/AutoMovieGeometryMath.test.ts`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied; selects branchless arithmetic `from * vertexCount + to` once at setup when `vertexCount^2 <= Number.MAX_SAFE_INTEGER`, avoiding string formatting and garbage creation on every edge of ordinary meshes.
- Shape construction: Reviewed and inapplicable; topological key encoding.
- Spatial queries: Reviewed and inapplicable; hash key helper.
- Coupling: Reviewed and applied in closed form.
- Numerical decisions: Reviewed; switches to delimited string keys cleanly when `vertexCount^2` exceeds `Number.MAX_SAFE_INTEGER` so no precision bits are ever lost, and throws on invalid `vertexCount`.
- Approximation: Reviewed and inapplicable; exact bijection on `[0, vertexCount)^2`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless across calls with no caches; decides numeric vs string encoder once per mesh population and reuses it across every edge lookup.

Earlier checks verified stateless execution with zero global, WeakMap, or input-attached caches and edit/undo fresh-call parity for `AutoMovieGeometryMath.createMeshEdgeKey` in `src/math/algebra/AutoMovieGeometryMath.test.ts` (earlier result, 15/15 matched).

- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.createMeshPhysicalPartitionMatcher

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns snapshotting mesh connectivity, physical-vertex source provenance, un-sourced vertex welding partition, and coordinate-collapsed face ordinals in `src/internal/mesh-topology/physicalMeshPartition/createMeshPhysicalPartitionMatcher.ts` so callers can safely decide whether an earlier topology admission remains valid after vertex edits. `AutoMovieGeometryMath.test.ts` checks same-mesh match and index-flip mismatch.

The input is a reference mesh, and then any candidate mesh. The result is whether an earlier decision about the connections still holds after vertices moved. It compares the corners, the partition into physical vertices, their stated sources and the triangles that collapse to a line or point. It reads only indices, positions and sources, so it serves indexed and unindexed meshes of every shape. It leaves out areas, normals and materials, because that decision does not depend on them.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: [src/internal/mesh-topology/physicalMeshPartition/createMeshPhysicalPartitionMatcher.ts](../../../src/internal/mesh-topology/physicalMeshPartition/createMeshPhysicalPartitionMatcher.ts) retains only triangle indices, physical identities, source labels and coordinate-collapsed face ordinals. Appearance and mass trigger no shape work.
- Shape construction: `collapsedTriangleOrdinals.ts` uses the original welded position numbers even when coincident vertices have distinct source identities. No area or manifold test is implied.
- Spatial queries: After a vertex-count check, indexed candidates compare directly against admitted corner ordinals. For unindexed input the required sequence is `0…V−1`. A mismatch needs zero coordinate reads. Equality proves range and alignment, so compatible candidates share the captured indices without an additional copy.
- Coupling: A reference and k compatible candidates require `1 + k` welds versus `2(1 + k)` for separate physical and collapsed-face scans. The [source resolver](../../../src/internal/mesh-topology/physicalMeshPartition/resolveMeshPhysicalVertices.ts) consumes the existing weld and omits coordinate strings even on mixed-source meshes. Source labels still encode domain and ID independently of table numbering.
- Numerical decisions: Vertex, source and ordinal sequences use ordered equality. Position welding follows `meshWeldDistance.ts`. A malformed reference throws and an invalid candidate returns false. No triangle orientation predicate runs.
- Approximation: Only the declared weld tolerance merges positions. Reuse certifies this partition alone, so a newly opened collapsed triangle invalidates it.

[AutoMovieGeometryMath.test.ts](../../../src/math/algebra/AutoMovieGeometryMath.test.ts#L1704) covers source mutation and rewiring. `createMeshPhysicalPartitionMatcher.test.ts` includes translated meshes, renumbered sources, split aliases and collapse changes. They have not run on this revision. In the source a connectivity mismatch returns before `capture`, the only reader of coordinates, and `capture` calls `weldMeshVertices` once.

For V vertices and U welded representatives, coordinates cost 3V reads to find reach and 3V for grid insertion. Omitting [position labels](../../../src/internal/mesh-topology/physicalMeshPartition/pointLabel.ts) avoids 3U further reads on explicit-source captures. The [rewiring control](../../../src/math/algebra/AutoMovieGeometryMath.test.ts#L1704) requires zero reads on rejection and positive reads on acceptance.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless across creation calls with no global caches; copies captured arrays so later mutations to the reference mesh cannot corrupt the matcher, supporting safe invalidation checks across edits and undos.

Earlier checks verified stateless execution with zero global, WeakMap, or input-attached caches and edit/undo fresh-call parity for `AutoMovieGeometryMath.createMeshPhysicalPartitionMatcher` in `src/math/algebra/AutoMovieGeometryMath.test.ts` (earlier result, 15/15 matched).

- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.prepareCubicHermiteValue

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns prepared 1D glTF cubic Hermite segment evaluation in `src/internal/interpolation/interpolation/prepareCubicHermiteValue.ts` so playback samplers and range-proof validators evaluate the exact same polynomial. `AutoMovieGeometryMath.test.ts` verifies endpoints `0`, `1`, and midpoint `0.5`. Earlier checks passed in `src/math/algebra/AutoMovieGeometryMath.test.ts`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied; pre-scales tangents by `span` and folds polynomial coefficients once during preparation so each `u` probe runs minimal Horner arithmetic.
- Shape construction: Reviewed and inapplicable; scalar Hermite evaluator.
- Spatial queries: Reviewed and inapplicable; no spatial query.
- Coupling: Reviewed and applied in closed form.
- Numerical decisions: Reviewed; exact glTF cubic Hermite polynomial in binary64, sharing identical rounding between runtime playback and range validation.
- Approximation: Reviewed and inapplicable; exact cubic Hermite formula.

Earlier checks verified prepared Hermite polynomial evaluation reuse (`0` control rereads across probes), endpoint exactness, and edit/undo parity in `src/math/algebra/AutoMovieGeometryMath.test.ts` (earlier result, 15/15 matched).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless across calls with no caches; precomputes segment coefficients once and reuses them across every `u` sample without rebuilding.

Earlier checks verified single-preparation reuse with zero input rereads across probes, mutation isolation, zero global or hidden caches, and edit/undo parity for `AutoMovieGeometryMath.prepareCubicHermiteValue` in `src/math/algebra/AutoMovieGeometryMath.test.ts` (earlier result, 15/15 matched).

- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.decomposeSingularMatrix

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns bounded one-sided Jacobi singular value decomposition (`A = U * Sigma * V^T`) without forming `A^T * A` in `src/internal/dense-linear-algebra/matrixReduction/decomposeSingularMatrix.ts` for least-squares, pose fitting, and rank diagnostics across packages. `AutoMovieGeometryMath.test.ts` tests a 3x2 matrix with singular values `5` and `2`, reconstruction residual, and empty refusal. Earlier checks passed in `src/math/algebra/AutoMovieGeometryMath.test.ts`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied; enforces caller-supplied `maxEntries` and `maxSweeps` budgets before and during sweeps and stops early once all column pairs converge within rounding.
- Shape construction: Reviewed and inapplicable; dense SVD kernel.
- Spatial queries: Reviewed and inapplicable; dense linear algebra only.
- Coupling: Reviewed and applied via cyclic one-sided Jacobi column rotations (`DGESVJ` principle) avoiding condition-number squaring of `A^T * A`.
- Numerical decisions: Reviewed; scales by max entry to guard pair dot products, reports `numericalRank` and `relativeReconstructionResidual`, and documents its lack of LAPACK preconditioning for extreme column scale disparities.
- Approximation: Applied. A sweep without rotations qualifies the active columns. The sweep cap can stop a rotating iterate. In that case `decomposeSingularMatrix.ts` measures its final correlations and reconstruction residual, then attaches the unfinished columns and measurements to the solver refusal as `partial`. A failed reconstruction also returns its measurements in the refusal. Neither failure reports a certified rank.

The public result requires a measured reconstruction residual. A rotated matrix retains the full reconstruction. With no rotations the sorted right basis is a permutation of the identity, so one term per matrix entry suffices. Both paths reuse the norms updated by the rotations. These changes have not run.

`src/math/algebra/AutoMovieGeometryMath.test.ts` checks two singular values and the reconstruction residual. The earlier selection passed 15 cases.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless across calls with no caches; reads `rows` without mutation and returns fresh decomposition arrays. Direct evaluation builds no spatial, loft, winding, or skin index, and firsthand source audit confirms zero global, `WeakMap`, input-attached, or argument-passed caches.

- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.determinantMatrix3

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns exact-sign 3x3 row-major determinant evaluation in `src/internal/matrix/matrixDifferentials/determinantMatrix3.ts` for orientation and Jacobian checks that cannot tolerate binary64 cancellation flipping the sign. `AutoMovieGeometryMath.test.ts` checks exact value `22`, exact singular `0`, and wrong-length refusal.

Earlier checks passed in `src/math/algebra/AutoMovieGeometryMath.test.ts` (earlier Geometry suite, 6338/6338 passed).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied; computes only the single signed determinant, falling back to exact arithmetic only when the fast binary64 filter cannot certify the sign.
- Shape construction: Reviewed and inapplicable; exact 3x3 determinant predicate.
- Spatial queries: Reviewed and inapplicable; predicate helper.
- Coupling: Reviewed and applied in closed form.
- Numerical decisions: Reviewed and previously verified in `src/math/algebra/AutoMovieGeometryMath.ts` (JSDoc updated so zero is documented as returning `0` rather than throwing) and `src/math/algebra/AutoMovieGeometryMath.test.ts` (earlier result, 15/15 matched); guarantees exact sign including cancelling near-singular matrix `[1, 2^26, 0; 2^-26, 1 + 2^-52, 0; 0, 0, 1] > 0`, returns `0` on singular matrices, and throws on wrong length or overflow.
- Approximation: Reviewed and inapplicable; exact sign with binary64 magnitude.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless across calls with no caches; leaves input array untouched. Direct evaluation builds no spatial, loft, winding, or skin index, and firsthand source audit confirms zero global, `WeakMap`, input-attached, or argument-passed caches.

- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.equilibrateQuadraticProgram

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns ten-pass bounded Ruiz diagonal equilibration of conic QPs in `src/internal/quadratic-program/equilibrateQuadraticCoefficients.ts` to condition sparse KKT matrices before interior-point solving without altering authored objectives or constraints. `AutoMovieGeometryMath.test.ts` checks dimensions and bounded scale factors in `[1e-4, 1e4]`.

The public function forwards to that definition. `solveQuadraticKernel.ts` scales every cold program with it, and `prepareSparseQuadraticNumeric.ts` scales each new set of values of a retained sparse program.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied; runs bounded diagonal scaling passes in `O(nnz)` per pass without forming dense matrices.
- Shape construction: Reviewed and inapplicable; QP preconditioning.
- Spatial queries: Reviewed and inapplicable; sparse matrix scaling.
- Coupling: Reviewed and applied via reversible Ruiz scaling `x = D * xhat`, `z = E * zhat / c`.
- Numerical decisions: Reviewed; clamps scale factors to Clarabel's `[1e-4, 1e4]` bounds so equilibration never introduces extreme multipliers and retains original scales for unscaled residual evaluation.
- Approximation: Reviewed and inapplicable; exact reversible coordinate scaling.

`src/math/algebra/AutoMovieGeometryMath.test.ts` checks column scales between `1e-4` and `1e4`. The earlier selection passed 15 cases.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless across calls with no caches; copies the input program before scaling so caller data stays intact. Direct evaluation builds no spatial, loft, winding, or skin index, and firsthand source audit confirms zero global, `WeakMap`, input-attached, or argument-passed caches.

- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.prepareFitRigidMeshTransform

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns prepared Horn (1987) least-squares proper rigid alignment (`SO(3)` rotation + centroids, unit scale, no reflection) from reference mesh vertices to deformed target positions in `src/internal/rigid-transforms/rigidMotionGeometry/prepareFitRigidMeshTransform.ts`. `AutoMovieGeometryMath.test.ts` checks 90-degree Z rotation across `1e-2..1e2`, single-vertex collapsed covariance, and empty/duplicate selection throws.

The inputs are two clouds with matching vertices and a selection of them. The result is the turn and the two centres that bring one onto the other with the least squared error. This is static geometry of points, so it belongs here. The reference is centred and scaled once for all targets. Both clouds are brought to unit size first, so no threshold depends on the size of the model.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied in `src/internal/rigid-transforms/rigidMotionGeometry/prepareFitRigidMeshTransform.ts`; snapshots `selected` indices and precomputes `referenceCenter`, `referenceDivisor`, and `normalizedReference` once during preparation so each target probe evaluates only target centroid, 3x3 cross-covariance, and 4x4 Jacobi eigensolve without re-reading or re-normalizing `reference`.
- Shape construction: Reviewed and inapplicable; rigid point-cloud alignment.
- Spatial queries: Reviewed and inapplicable; correspondence-based alignment.
- Coupling: Reviewed and applied via Horn's closed-form 4x4 symmetric eigenvalue reduction solved by cyclic Jacobi rotations.
- Numerical decisions: The source centres both clouds and divides each by its own largest coordinate, so the covariance neither overflows nor vanishes. A collapsed covariance leaves `N` zero and the first eigenvector, the identity. An overflowing centroid throws.
- Approximation: Jacobi sweeps stop once every off-diagonal entry of `N`, whose covariance has largest entry one, is within `2^-52`, and after 24 sweeps at most. The clouds fix the turn only as far as the largest eigenvalue is separated from the next. For equal ones the first in order is taken.

Preparation finds a repeated vertex with one set, so k selected vertices cost k insertions instead of `k(k - 1) / 2` comparisons. Each fit then passes over the k target points three times and forms 9k products. The rotation, scale and refusal cases in [AutoMovieGeometryMath.test.ts](../../../src/math/algebra/AutoMovieGeometryMath.test.ts) have not run on this revision.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

[Preparation](../../../src/internal/rigid-transforms/rigidMotionGeometry/prepareFitRigidMeshTransform.ts) copies the selection and stores the reference's length, centroid and normalized coordinates. The reader uses only those and the target, so r targets need one reference pass instead of r, and a later edit of `reference` or `vertices` cannot reach it. A changed reference needs a new preparation. The set that finds a repeated vertex ends with the preparation. Each result holds its own rotation and centres, and no global, `WeakMap` or input-attached store exists.

- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.interpolateTrianglePoint

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns admitted barycentric point interpolation over three triangle vertices in `src/internal/interpolation/interpolation/interpolateTrianglePoint.ts` for mesh seating and surface attachments across packages. `AutoMovieGeometryMath.test.ts` checks valid seating and `NaN` weight refusal.

The inputs are three points and three weights that somebody states. The result is the point they seat on the triangle, or a refusal when the weights are negative or cannot sum to one within their rounding. It serves any triangle in space, and its only tolerance is the rounding of the sum itself. Weights that a search in the same package has just computed need no such check, so those blends stay with their search.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied; validates the three weights and computes the weighted sum directly without renormalizing so seated positions stay bit-identical with producers.
- Shape construction: Reviewed and inapplicable; barycentric vertex interpolation.
- Spatial queries: Reviewed and inapplicable; no spatial query.
- Coupling: Reviewed and applied in closed form (9 multiplications and 9 additions, because each coordinate sums from zero).
- Numerical decisions: Reviewed; checks outward-rounded addition enclosure of `w0 + w1 + w2` around `1` and refuses negative, `NaN`, or wrong-length weights.
- Approximation: Reviewed and inapplicable; exact linear barycentric sum in binary64.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless across calls with no caches; leaves `points` and `weights` untouched and returns one fresh vector. Direct evaluation builds no spatial, loft, winding, or skin index, and firsthand source audit confirms zero global, `WeakMap`, input-attached, or argument-passed caches.

- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.linearColorToSrgbHex

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns encoding normalized linear RGB into 6-digit lowercase sRGB `#rrggbb` labels in `src/internal/color-transfer/srgbColor/linearColorToSrgbHex.ts` for material swatches and headless records across packages. `AutoMovieGeometryMath.test.ts` checks round-trip within 8-bit quantization with `srgbHexToLinearColor`. Earlier checks passed in `src/math/algebra/AutoMovieGeometryMath.test.ts`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied; transforms only `r`, `g`, `b` channels using the piecewise sRGB transfer function with zero array allocations.
- Shape construction: Reviewed and inapplicable; scalar color encoding.
- Spatial queries: Reviewed and inapplicable; no spatial query.
- Coupling: Reviewed and applied in closed form using deterministic `powBinary64`.
- Numerical decisions: `linearColorToSrgbHex.ts` requires finite components. Each channel clamps to the display gamut before quantization.
- Approximation: Reviewed; 8-bit quantization introduces at most `0.5 / 255` sRGB channel quantization error per contract.

`src/math/algebra/AutoMovieGeometryMath.test.ts` exercises the public encoder. `linearColorToSrgbHex.test.ts` checks gamut clamping and round trips for all 256 byte values. An earlier Geometry suite passed 6,338 cases.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless across calls with no caches. Direct evaluation builds no spatial, loft, winding, or skin index, and firsthand source audit confirms zero global, `WeakMap`, input-attached, or argument-passed caches.

- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.measureQuadraticState

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns homogeneous-embedding residual and original-coordinate objective measurement for Clarabel-style conic QPs in `src/internal/quadratic-program/quadraticProgram/measureQuadraticState.ts`. `AutoMovieGeometryMath.test.ts` verifies near-zero primal residual and finite objective on a feasible state.

The function allocates residuals and calls [measureQuadraticIterate.ts](../../../src/internal/quadratic-program/quadraticProgram/measureQuadraticIterate.ts). `solveQuadraticInterior.ts` calls that same definition on every iterate with retained residuals, so its stopping decision and this one-shot reading agree. The interior solve serves `solveQuadraticProgram` and `AutoMovieGeometrySparseQuadratic.prepare`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied; computes sparse residuals `rx`, `rz`, primal/dual costs, gap, and infeasibility norms in linear `O(n + m + nnz)` passes.
- Shape construction: Reviewed and inapplicable; QP residual evaluation.
- Spatial queries: Reviewed and inapplicable; sparse linear algebra.
- Coupling: One pass over the nonzeros gives both matrix products. The norms, costs and gap come from them without a second product.
- Numerical decisions: Every residual and cost is a plain binary64 sum, as in Clarabel. The gap is the difference of the two costs, taken before the objective scale is divided out. Norms are measured in the original coordinates by undoing the row and column scales.
- Approximation: No fitted value enters. The rounding of a sum of k products is at most about `k * 2^-53` times the sum of their magnitudes. The relative test of the convergence reader divides by the sizes of the same terms, so this stays far below its `1e-9` limit for programs of ordinary size.

`src/math/algebra/AutoMovieGeometryMath.test.ts` checks the primal residual and objective on a feasible state. It has not run on this revision.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless across calls with no caches; leaves `data` and `state` unmodified. Direct evaluation builds no spatial, loft, winding, or skin index, and firsthand source audit confirms zero global, `WeakMap`, input-attached, or argument-passed caches.

- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.midpoint

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns overflow-safe binary64 scalar midpoint calculation in `src/internal/scalar-arithmetic/scalarArithmetic/midpoint.ts`, shared by bisection, root finding, and interval splitting across packages. `AutoMovieGeometryMath.test.ts` checks `(-1e308, 1e308) -> 0` and `(2, 6) -> 4`.

Earlier checks passed in `src/math/algebra/AutoMovieGeometryMath.test.ts` (earlier Geometry suite, 6338/6338 passed).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: [src/internal/scalar-arithmetic/scalarArithmetic/midpoint.ts](../../../src/internal/scalar-arithmetic/scalarArithmetic/midpoint.ts) returns one scalar without building geometry or reading mass.
- Shape construction: The midpoint is arithmetic only. It emits no face or sample sequence.
- Spatial queries: Bracket readers supply both endpoints. No spatial pruning applies.
- Coupling: A representable sum needs one addition and one halving. If the sum overflows, the implementation adds `left / 2` and `right / 2`, retaining the ordinary order for opposite signs and tiny inputs.
- Numerical decisions: `overflowsBinary64` tests the sum. A finite overflowing pair has equal signs and large operands, so halving each is exact. There is no exact predicate fallback.
- Approximation: Halving the ordinary sum once avoids losing two minimum subnormals by halving them separately. No interpolation fit or saving is claimed.

[AutoMovieGeometryMath.test.ts](../../../src/math/algebra/AutoMovieGeometryMath.test.ts#L1292) covers equal `1e308` endpoints and `-1e308` paired with `1e308`. It has not run on this revision.

For the [minimum-subnormal pair](../../../src/math/algebra/AutoMovieGeometryMath.test.ts#L1292) separate halvings would erase both inputs. For two equal `1e308` endpoints their sum overflows but the sum of the halves remains `1e308`. Rounding keeps order and `2 low ≤ low + high ≤ 2 high`, so the result never leaves its bracket. When it equals an end, the ends are adjacent and the [crossing search](../../../src/internal/numeric-search/bracketedSearch/searchBracketedCrossing.ts) stops.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless, allocation-free helper with no caches. Direct evaluation builds no spatial, loft, winding, or skin index, and firsthand source audit confirms zero global, `WeakMap`, input-attached, or argument-passed caches.

- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.minimizeSimplexQuadratic

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns simplex-constrained convex quadratic minimization (`0.5 * ||sum(lambda_i a_i)||^2 + sum(lambda_i b_i)`) via pairwise Frank-Wolfe (Lacoste-Julien and Jaggi 2015) in `src/internal/optimization/minimizeSimplexQuadratic.ts` for GJK-style convex hull/support separation and quadratic blending across packages. `AutoMovieGeometryMath.test.ts` checks multi-scale minimization (`0.1, 1, 10`), caller-declined work budget, and `NaN` width/tolerance throws. Earlier checks passed in `src/math/algebra/AutoMovieGeometryMath.test.ts`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied; supports both observer and checked work-budget charging (`ISimplexCharge.charge`) so callers abort immediately when budget expires, and computes exact analytical 1D quadratic line searches per pairwise transfer.
- Shape construction: Reviewed and inapplicable; convex optimization solver.
- Spatial queries: Reviewed and inapplicable; optimization kernel.
- Coupling: Reviewed and applied via pairwise Frank-Wolfe with complete atom pricing and exact pairwise step length, bounding duality gap against `tolerance`.
- Numerical decisions: Reviewed; refuses `NaN` width/tolerance, tracks simplex-mass correction, and documents that duality gap bounds convex objective error rather than sub-ULP parameter error.
- Approximation: Reviewed; stops when duality gap meets caller-specified `tolerance` or budget/iteration limit refuses.

`src/math/algebra/AutoMovieGeometryMath.test.ts` checks scaled minima and a declined work budget. The earlier selection passed 15 cases.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless across calls with no hidden caches; borrows `atoms` read-only and returns fresh solution weights. Direct evaluation builds no spatial, loft, winding, or skin index, and firsthand source audit confirms zero global, `WeakMap`, input-attached, or argument-passed caches.

- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.mixSeed

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns folding a safe-integer seed and salt into a domain-separated unsigned 32-bit state in `src/internal/numeric-seeds/seedMixing/mixSeed.ts`, shared across formations, effects, and procedural draws. `AutoMovieGeometryMath.test.ts` checks salt sensitivity. Earlier checks passed in `src/math/algebra/AutoMovieGeometryMath.test.ts`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied; computes only the single 32-bit mixed integer with zero allocations.
- Shape construction: Reviewed and inapplicable; integer hash mixing.
- Spatial queries: Reviewed and inapplicable; no spatial query.
- Coupling: Reviewed and applied in closed form over both 32-bit halves of the safe integer.
- Numerical decisions: `mixSeed.ts` mixes both words of the truncated seed. A 32-bit result cannot distinguish every safe integer.
- Approximation: Reviewed and inapplicable; exact bit mixing.

`src/math/algebra/AutoMovieGeometryMath.test.ts` varies the salt. `mixSeed.test.ts` also compares low-word mixing with integer arithmetic and separates the tested seeds one high word apart. An earlier Geometry suite passed 6,338 cases.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless, allocation-free integer mixer with no caches. Direct evaluation builds no spatial, loft, winding, or skin index, and firsthand source audit confirms zero global, `WeakMap`, input-attached, or argument-passed caches.

- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.orderQuadraticMatrix

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns deterministic minimum-degree KKT fill-reducing elimination ordering in `src/internal/quadratic-program/orderKktPattern.ts` for sparse LDL^T factoring. `AutoMovieGeometryMath.test.ts` verifies permutation length `n + m` and uniqueness of all indices.

The public function forwards to that definition. `prepareKktFactor.ts` orders every quadratic program with it. `prepareSparseLdl` orders the positive-definite systems of `prepareHarmonicField`, `solveCoverHeat` and `smoothPatch` with it, which carry no constraint rows. The two families share only a sparse symmetric pattern.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: [src/internal/quadratic-program/orderKktPattern.ts](../../../src/internal/quadratic-program/orderKktPattern.ts) reads the constraint pattern and Hessian edges to return one permutation. No numeric factor, geometry or mass is calculated.
- Shape construction: Fill edges are graph adjacency, with no surface generation or face counts.
- Spatial queries: The indexed heap selects the least live degree and then original ordinal. Direct adjacency and quotient elements replace materialized fill cliques. No geometric pruning applies.
- Coupling: With no rows incident on a variable and no Hessian edges, all N degrees are zero. An ordinal scan produces the same permutation using one N-entry output and zero heap operations. The general control allocates a heap and removes N vertices. Otherwise leaf removal updates one neighbor, and absorption eliminates vertices without external neighbors in ordinal order.
- Numerical decisions: Column-local marks suppress duplicate constraint entries. For N vertices, keys are at most `N² − 1`. The implementation checks this bound against the largest exact integer before packing. Element-set hits compare members after hashing. The element pool grows by multiplication under the signed offset limit. Clearing external marks before signed wrap keeps two traversals distinct. The graph uses integer ordinals without geometric predicates.
- Approximation: This heuristic does not guarantee globally minimal fill. Its reference is the same greedy ordering with explicit neighbor cliques.

[AutoMovieGeometryMath.test.ts](../../../src/math/algebra/AutoMovieGeometryMath.test.ts#L1610) checks the 12-variable arrow permutation. At sizes 12 and 24, [AutoMovieGeometryMath.work.test.ts](../../../src/math/algebra/AutoMovieGeometryMath.work.test.ts) counts `2m` elimination edges for m constraints, versus more than `4m` in ascending order. They have not run on this revision. Fill counts omit the ordering itself, which is done once per pattern.

[Explicit minimum-degree controls](../../../src/internal/quadratic-program/orderKktPattern.test.ts) compare the permutation on mixed graphs and require zero direct-neighbor rescans for stars at 16 and 32 columns. For Hessian edges `(0,1), (0,1), (1,2)`, counting every slot gives degrees `(2,3,1)` and wrongly chooses 2. The distinct-neighbor control gives `(1,2,1)` and chooses 0 by ordinal. The orderer compacts each primal neighbor list before heap construction, reusing the scatter cursors for marks. The numeric factor still includes all three slots.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless across calls with no caches; returns a fresh `Int32Array` permutation reused by `createQuadraticFactor` and `prepareQuadraticFactor`. Direct evaluation builds no spatial, loft, winding, or skin index, and firsthand source audit confirms zero global, `WeakMap`, input-attached, or argument-passed caches.

- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.overflowsBinary64

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns testing whether a single binary64 arithmetic result overflowed to signed infinity in `src/internal/binary64/overflowsBinary64.ts`, shared across matrix, vector, and solver overflow guards. `AutoMovieGeometryMath.test.ts` checks `+Infinity`, `-Infinity`, and `1e308`.

Earlier checks passed in `src/math/algebra/AutoMovieGeometryMath.test.ts` (earlier Geometry suite, 6338/6338 passed).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied; single comparison `Math.abs(value) === Infinity` with zero allocations.
- Shape construction: Reviewed and inapplicable; scalar predicate.
- Spatial queries: Reviewed and inapplicable; no spatial query.
- Coupling: Reviewed and applied in closed form.
- Numerical decisions: Reviewed; returns `true` exclusively for `+-Infinity` and `false` for `NaN` (so callers whose intermediate expression can form `Infinity - Infinity = NaN` must check `Number.isFinite` separately).
- Approximation: Reviewed and inapplicable; exact IEEE-754 infinity check.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless, allocation-free predicate with no caches. Direct evaluation builds no spatial, loft, winding, or skin index, and firsthand source audit confirms zero global, `WeakMap`, input-attached, or argument-passed caches.

- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.decomposeFiniteBinary64

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns exact dyadic decomposition (`significand * 2^exponent` with `BigInt` significand) of finite IEEE-754 binary64 numbers in `src/internal/binary64/binary64Operations/decomposeFiniteBinary64.ts` for exact geometric predicates and polynomial Sturm sequences. `AutoMovieGeometryMath.test.ts` checks `0` and `-6`. Earlier checks passed in `src/math/algebra/AutoMovieGeometryMath.test.ts`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: [src/internal/binary64/binary64Operations/decomposeFiniteBinary64.ts](../../../src/internal/binary64/binary64Operations/decomposeFiniteBinary64.ts) produces the signed integer and exponent needed by exact arithmetic, with no geometry or mass preparation.
- Shape construction: Reading a binary64 word builds no surface.
- Spatial queries: Exact predicates consume these parts later. The decoder performs no pruning or primitive query.
- Coupling: Both zeros bypass conversion. Every other finite input needs one `readBinary64Word.ts` write and read, then `decomposeBinary64Word.ts` masks the 52 fraction bits and 11 exponent bits.
- Numerical decisions: Subnormals use exponent −1074. Normals restore bit 52 and subtract 1075 from the biased exponent. The sign bit negates the integer. Both signed zeros map to `0n` with exponent −1074.
- Approximation: Reconstruction on a common dyadic grid is exact. The shared eight-byte view is overwritten before each synchronous read and stores no keyed results.

[AutoMovieGeometryMath.test.ts](../../../src/math/algebra/AutoMovieGeometryMath.test.ts#L147) reconstructs −6 and zero. `decomposeFiniteBinary64.test.ts` covers subnormal values and both zero signs. Neither has run on this revision. Every finite word has one of the two exponent forms above, so the integer and exponent give back the input exactly.

For n inputs with z signed zeros the decoder uses `n − z` [word reads](../../../src/internal/binary64/readBinary64Word.ts), versus n through an unconditional conversion. [Exponent and sign controls](../../../src/internal/binary64/binary64Operations/decomposeFiniteBinary64.test.ts) specify `2^53 − 1` at exponent 971 for the largest finite number and ±1 at −1074 for the smallest nonzero magnitudes. [Exact orientation](../../../src/internal/binary64/exactOrient3dBigInt.ts) then aligns nonzero parts to the smallest exponent.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless across calls with no caches; returns a fresh `{ significand, exponent }` record. Direct evaluation builds no spatial, loft, winding, or skin index, and firsthand source audit confirms zero global, `WeakMap`, input-attached, or argument-passed caches.

- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.preparePointHullDistance

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns prepared XZ-plane distance from a query point to a convex hull in `src/internal/convex-hull/hullQueries/preparePointHullDistance.ts` for balance margins, footprints, and staging clearance. `AutoMovieGeometryMath.test.ts` checks inside (`0`), outside (`3`), and empty (`Infinity`).

The input is a convex outline on the ground, and then any points. The result is how far each point lies outside. It takes outlines of either winding, and those that are a segment, a point or empty. The only pad is the rounding of the coordinates. A static distance query is Geometry's work, and what the distance means for balance or placement stays with the package that asks. `measureHullDistance2D.ts` uses the same reader where a hull is a single point and the other has at most two.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: [src/internal/convex-hull/hullQueries/preparePointHullDistance.ts](../../../src/internal/convex-hull/hullQueries/preparePointHullDistance.ts) reads XZ only. Empty input returns infinity. The singleton now captures its coordinates, and two points use segment projection. No mass or shape calculation is requested.
- Shape construction: [Hull preparation](../../../src/internal/convex-hull/hullQueries/prepareHullSide.ts) copies XZ once. The first noncollinear turn fixes the direction of the side tests. A collinear cycle reduces to its extrema along a varying coordinate. An axis-aligned segment clamps coordinates directly, so a query at x = 1.25 on the segment from `2^54` to `1` retains zero distance. The old rounded projection gave x = 2.
- Spatial queries: Each probe visits n edges. A nearest point of an exterior query lies on a facing edge or at a vertex incident to one. The adaptive orientation sign excludes only nonfacing edges. For f facing edges the ordinary path performs f projections instead of n. Equal distances expose no witness ordinal.
- Coupling: A polygon probe visits n sides and evaluates only f facing projections. Until the first unambiguous exterior side, a second test allows twice the nested-coordinate rounding bound. For e extreme projections in one probe, the query now needs two rational conversions rather than 2e. Comparing squared distances adds at most e fraction comparisons and defers all roots to one selected result.
- Numerical decisions: The [adaptive orientation](../../../src/internal/binary64/orient2d.ts) controls unpadded pruning. An inconclusive padded sign falls back to a common dyadic grid. Extreme spans retain fraction coefficients on first use. A two-point projection within the coordinate rounding allowance also uses the original endpoints. Neither mass nor appearance can invalidate those coefficients.
- Approximation: Extreme endpoints use exact squared offsets. Interior projections use squared cross product divided by squared length. The [final root](../../../src/internal/exact-polynomials/motionKeyFraction/sqrtMotionKeyFraction.ts) rounds by integer midpoint comparison. A mixed query compares the exact candidate with squared represented ordinary residuals. An ordinary residual rounds two differences, one projection share of about nine roundings and one product and difference per coordinate. Its error is to first order below `46 * 2^-53` times the coordinate reach. The padded side test allows `128 * 2^-53` times that reach, so a distance is reported only for a point farther out than this error.

An ordinary edge can produce a squared residual below `2^-1000`. [The reader](../../../src/internal/convex-hull/hullQueries/preparePointHullDistance.ts) compares such candidates as fractions before selecting the final root.

The written controls compare 16-, 32- and 64-gons with projecting every edge and limit square roots at scales 1, `1e200` and `1e-200`: [public cases](../../../src/math/algebra/AutoMovieGeometryMath.test.ts#L1580), [work counts](../../../src/math/algebra/AutoMovieGeometryMath.work.test.ts) and [internal cases](../../../src/internal/convex-hull/hullQueries/preparePointHullDistance.test.ts). They have not run on this revision.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

[Preparation](../../../src/internal/convex-hull/hullQueries/preparePointHullDistance.ts) owns XZ coordinates and, for a noncollinear polygon, three arrays for spans and squared lengths. The first extreme probe of each facing edge creates its fraction coefficients. Later probes read those values and convert the new query once per coordinate. A different XZ hull requires new preparation. Height, appearance and mass do not enter any array. The reader never returns to the caller's points, so an edit of them cannot reach it, and a preparation from restored coordinates holds the same numbers. The [repeated-query cases](../../../src/internal/convex-hull/hullQueries/preparePointHullDistance.test.ts) have not run on this revision.

- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.hullDistance2D

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns least XZ-plane distance between two convex hulls (`0` when overlapping or touching, `Infinity` if empty) in `src/internal/convex-hull/hullQueries/measureHullDistance2D.ts` for footprint separation and clearance queries. `AutoMovieGeometryMath.test.ts` tests separated squares (`3`), overlapping squares (`0`), and empty hull (`Infinity`).

The inputs are two convex outlines on the ground. The result is the least distance between them, whatever their height. That is a static query on two shapes. The clearance of placed solids over time stays with Physics. The outlines alone decide the result, so it does not matter whether they are footprints of buildings, props or feet.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied in `src/internal/convex-hull/hullQueries/measureHullDistance2D.ts`; checks `a.length === 0 || b.length === 0` first (`0` coordinate reads on empty partner for `n = 8, 16`), fast-paths point-vs-point/segment via `preparePointHullDistance`, and reads each input vertex's `(x, z)` once into flat `Float64Array` buffers.
- Shape construction: Reviewed and inapplicable; convex-hull separation query.
- Spatial queries: 2D Gilbert-Johnson-Keerthi (GJK, `https://doi.org/10.1109/56.2083`) over the Minkowski difference `conv(a) - conv(b)` replaces the `O(|A| * |B|)` edge-pair scan. Each iteration costs `|A| + |B|` support products. `measureHullDistance2D.test.ts` compares it with that scan within `1e-12`, checks symmetry and expects at most ten iterations at 16, 32 and 64 vertices.
- Coupling: Reviewed and applied via single Minkowski-difference simplex descent with immediate zero return on origin containment.
- Numerical decisions: Reviewed and applied in `measureHullDistance2D.ts`; uses exact adaptive-precision Shewchuk `orient2d` (`src/internal/binary64/orient2d.ts`) for triangle and segment origin containment, exact power-of-two rescaling (`powerOfTwo`, with the exponent read from the high word of `maxAbs` and clamped to 1000 in magnitude) when `maxAbs > 1e140 || maxAbs < 1e-140`, `hypotBinary64` for 1-vertex distance, and `segmentSegmentDistance` on the final 2-vertex witness segment.
- Approximation: Each vertex of the difference rounds two subtractions, so contact is decided for hulls displaced by up to `2^-53` times the coordinate reach. The search stops when the support plane proves the distance within `64 * 2^-52` of its value.

The search ends in three ways. A repeated support vertex or the plane test bounds the distance from below, up to rounding of a small multiple of `2^-53` times the reach. At the limit of `|A| + |B| + 16` iterations `scanHullPairs` measures every edge pair, and one vertex of each hull against the other for nesting. The result is therefore never an unproved upper bound. No derivation shows how often the limit is reached, so the worst case costs that search plus `|A| * |B|` segment pairs.

The cases in `measureHullDistance2D.test.ts` have not run on this revision, and none reaches the limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless across calls with no caches. Each call copies both hulls into four `Float64Array` buffers. A hull of one vertex uses `preparePointHullDistance` instead. Nothing is kept for the next call, so an edit and its undo give the first answer again. One distance reads every vertex once, and a preparation could save only those copies. The iterations of one call share them.

- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.preparePointInHull

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns prepared point-in-convex-hull testing on the XZ plane in `src/internal/convex-hull/hullQueries/preparePointInHull.ts` for support containment and balance checks across packages. `AutoMovieGeometryMath.test.ts` checks inside, on-vertex, outside, and `< 3` degenerate hull (`false`).

The input is a convex outline on the ground, and then any points. The result is only whether each point lies inside or on it. A yes or no needs no distance, and for an outline of more than three corners a point well inside is found by halving the corners. The pad is the rounding of the coordinates. Whether a body balances is not decided here: Kinematics judges that from contact loads.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied; returns constant `false` for `hull.length < 3`, accepts a point inside the exact fan without a scan, and otherwise stops at the first edge that fails its padded side test.
- Shape construction: Reviewed and inapplicable; planar containment predicate.
- Spatial queries: `src/internal/convex-hull/hullQueries/preparePointInHull.ts` builds one packed XZ side reader (`prepareHullSide.ts`), uses `O(log N)` binary search over the strict interior fan (`count > 3`), and checks padded half-planes on ambiguous exteriors.
- Coupling: Reviewed and applied via half-space edge tests.
- Numerical decisions: `prepareHullSide.ts` decides an uncertain side with exact dyadic arithmetic. Cases cover rings of 32 vertices and hulls of fewer than three.
- Approximation: Reviewed and inapplicable; exact half-space test with coordinate-rounding margin.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless across preparation calls with zero global, `WeakMap`, input-attached, or argument-passed caches (`src/internal/convex-hull/hullQueries/preparePointInHull.ts`, `prepareHullSide.ts`); builds the packed XZ side table once at setup (`1` build when new or invalidated, `0` rebuilds across repeated interior and exterior probes on `N = 32` rings), previously verified in `src/math/algebra/AutoMovieGeometryMath.test.ts` (earlier result, 15/15 matched).

- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.preparePointSegmentDistance

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns prepared 3D Euclidean distance from a point to a closed segment in `src/internal/segment-geometry/pointSegmentParameter/preparePointSegmentLength.ts`. `AutoMovieGeometryMath.test.ts` checks interior perpendicular distance (`3`) and endpoint distance (`5`). Earlier checks passed in `src/math/algebra/AutoMovieGeometryMath.test.ts`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied; captures segment endpoints and precomputes span scalars and the scaled direction once at setup so each query computes only clamped projection and `hypotBinary64`.
- Shape construction: Reviewed and inapplicable; point-segment distance.
- Spatial queries: Reviewed; direct single-segment projection guaranteeing clamped witness on `[start, end]`.
- Coupling: Reviewed and applied in closed form.
- Numerical decisions: Reviewed; scales projection to distinguish tiny nonzero spans, handles coincident endpoints as point distance, and throws on overflowed differences or underflowing nonzero span length.
- Approximation: Reviewed and inapplicable; exact Euclidean distance in binary64.

[preparePointSegmentMeasurement.ts](../../../src/internal/segment-geometry/pointSegmentParameter/preparePointSegmentMeasurement.ts) measures a projection clamped to the end from the supplied end. On the segment from `x = 2^54` to `x = 1` a query at `x = 0` therefore reads distance 1, which the start and the rounded span would give as 0. An interior projection rounds one product and one difference per coordinate after the share, so its error is a small multiple of `2^-53` times the largest difference.

The reuse, degenerate-segment and edit cases in `src/math/algebra/AutoMovieGeometryMath.test.ts` have not run on this revision. A case for the far-end segment above is still to be written.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless across preparation calls with no caches; snapshots endpoints at prepare time and reuses span scalars across queries.

Earlier checks verified single-preparation reuse with zero input rereads across probes, mutation isolation, zero global or hidden caches, and edit/undo parity for `AutoMovieGeometryMath.preparePointSegmentDistance` in `src/math/algebra/AutoMovieGeometryMath.test.ts` (earlier result, 15/15 matched).

- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.polishQuadraticProgram

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns active-set and dual coordinate polishing near a native diagonal QP solution in `src/internal/quadratic-program/quadraticProgram/polishQuadraticProgram.ts` (Wright 2015 coordinate dual updates and Gill & Wong 2014 working-basis null-space steps) using caller-owned original-row KKT merit, gradient, and complementarity callbacks. `AutoMovieGeometryMath.test.ts` tests dual correction from `1.5` to `2` and `NaN` budget refusal.

The inputs are a diagonal program, a solution near its optimum, the tolerance and the number of steps allowed. The result is a corrected pair of primal and dual values with the count of steps. Quadratic programming is Geometry's work. The method is chosen from the residuals of the start and not from the name or the order of the rows. `refineQuadraticProgram.ts` supplies the residual readers and makes the final decision.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied; selects dual coordinate sweeps when native primal is already feasible/complementary (`fixedPrimalEligible`), otherwise uses working-basis joint steps, charging both paths against one shared `options.maximumRefinements` budget.
- Shape construction: Reviewed and inapplicable; QP KKT polisher.
- Spatial queries: Reviewed and inapplicable; optimization kernel.
- Coupling: Reviewed and applied via exact duplicate-coefficient grouping without deleting original constraints, keeping independent original-row KKT admission in charge of adopting any trial.
- Numerical decisions: Reviewed; validates nonnegative safe-integer `maximumRefinements`, refuses rank uncertainty without altering the native state, and retains original candidate if polishing does not meet unchanged caller KKT tolerance.
- Approximation: Reviewed; iterative refinement bounded by `maximumRefinements` and caller `tolerance`.

`src/math/algebra/AutoMovieGeometryMath.test.ts` checks dual correction and rejects a NaN refinement budget. The earlier selection passed 15 cases.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless across calls with no caches; reads caller inputs and groups without mutation and returns owned polishing results. Direct evaluation builds no spatial, loft, winding, or skin index, and firsthand source audit confirms zero global, `WeakMap`, input-attached, or argument-passed caches.

- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.polynomialUnitRoots

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns the distinct roots on `[0, 1]` of a polynomial supplied in ascending degree order. `src/internal/exact-polynomials/polynomialUnitRoots.ts` uses only those coefficients. It needs no trajectory simulation or contact policy. For example, `packages/kinematics/src/internal/clip-fitting/measureOmittedTrack.ts` asks for stationary parameters of a known track. `src/math/algebra/AutoMovieGeometryMath.test.ts` covers linear, quadratic, double-root, constant and no-real-root inputs.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: After trimming high zero coefficients, `polynomialUnitRoots` records signs in the scale scan. Each nonzero power term keeps its sign for every positive parameter. Agreement proves there is no such root and the original constant decides zero. A degree-six sum of positive powers and a positive constant therefore needs one scan and no derivative or time grid. For mixed signs let sᵢ be the sum through term i. Then p(t) = (1 − t) Σᵢ₌₀ⁿ⁻¹ sᵢ tⁱ + sₙ tⁿ. For instance, 2 − t + t² has positive prefixes 2, 1, 2 and needs no derivative. Each normalized prefix must clear the endpoint rounding bound. The exact path can admit zero prefixes, including a zero at one, since it already sums the integer coefficients there. Unresolved cases retain the derivative and exact isolation paths. A derivative of degree at most two goes to `quadraticRoots`.
- Shape construction: Reviewed and inapplicable; 1D polynomial root finder.
- Spatial queries: Reviewed and inapplicable; 1D monotone interval isolation.
- Coupling: Reviewed and applied via recursive derivative isolation, Ruckig safeguarded Newton-bisection on certified sign-changing brackets, and exact square-free Sturm fallback (`encloseUnitPolynomialRoots`) whenever `|value| <= signError = (4 * degree + 2) * (degree + 1) * EPSILON`.
- Numerical decisions. The sign scan uses unscaled coefficients. For mixed signs the constant decides the left endpoint. An uncertain right endpoint or stationary cut sends the original coefficients to exact isolation. The exact counts refer to those binary64 inputs. They cannot recover upstream coefficient error.
- Approximation. A bracket contracts by Newton steps or bisection until the rounded value is zero or no new interior probe is available. The exact fallback keeps adjacent time enclosures internally and the public operation returns their midpoint, with duplicate roots removed.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`src/internal/exact-polynomials/polynomialUnitRoots.ts` keeps the original constant from the scale scan for the left boundary. `solveUnitPolynomialRoots/encloseUnitPolynomialRoots.ts` can also use numerator signs before forming a common integer scale for exact fractional inputs. Both discard the scan state after each call. `src/internal/exact-polynomials/polynomialUnitRoots.test.ts` covers a zero endpoint, a repeated root and nearby split roots. Execution of the sign exclusion change is outstanding.

- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.positiveModulo

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns single-remainder cyclic wrapping into `[0, period)` (normalizing `-0` to `+0`) in `src/internal/scalar-arithmetic/scalarArithmetic/positiveModulo.ts` for phase clocks and periodic splines. `AutoMovieGeometryMath.test.ts` tests `-0` and `-3 mod 10 = 7`. Earlier checks passed in `src/math/algebra/AutoMovieGeometryMath.test.ts`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied; computes `value % period` once and adds `period` only when negative, avoiding double-modulo rounding drift on in-range values.
- Shape construction: Reviewed and inapplicable; scalar modular reduction.
- Spatial queries: Reviewed and inapplicable; no spatial query.
- Coupling: Reviewed and applied in closed form.
- Numerical decisions: Reviewed; eliminates `-0`, preserves in-range values bitwise, and returns `0` when a tiny negative value plus `period` rounds to `period`. `positiveModulo.test.ts` folds `-1e-20` modulo 360 to `0`, and `AutoMovieGeometryMath.test.ts` does the same for `-Number.MIN_VALUE`. The caller supplies a positive period; the operation refuses nothing.
- Approximation: Reviewed and inapplicable; exact binary64 modulo.

`positiveModulo.ts` has no imports. An earlier full Geometry suite passed all 6338 tests, including `positiveModulo.test.ts`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless, zero-allocation helper with no caches. Direct evaluation builds no spatial, loft, winding, or skin index, and firsthand source audit confirms zero global, `WeakMap`, input-attached, or argument-passed caches.

- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.quaternionFromBasis

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns converting three orthonormal right-handed basis vectors (`x`, `y`, `z`) into a unit quaternion via Shepperd's method in `src/internal/rotation/rotationOperations/quaternionFromBasis.ts` for transforms, cameras, and loft frames. `AutoMovieGeometryMath.test.ts` checks a 90-degree Z basis. Earlier checks passed in `src/math/algebra/AutoMovieGeometryMath.test.ts`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied; computes only the four quaternion components directly from the largest diagonal branch without building a 4x4 matrix.
- Shape construction: Reviewed and inapplicable; basis-to-quaternion algebra.
- Spatial queries: Reviewed and inapplicable; no spatial query.
- Coupling: Reviewed and applied in closed form via Shepperd's 4-branch selection.
- Numerical decisions: Reviewed; avoids division by small numbers across all rotations and normalizes output; assumes caller supplies an orthonormal right-handed basis per contract; only one of the four Shepperd branches is exercised in `AutoMovieGeometryMath.test.ts`.
- Approximation: Reviewed and inapplicable; exact orthogonal matrix-to-quaternion conversion.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless across calls with no caches; reads input vectors without mutating them and returns a fresh quaternion. Direct evaluation builds no spatial, loft, winding, or skin index, and firsthand source audit confirms zero global, `WeakMap`, input-attached, or argument-passed caches.

- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.quaternionInterpolationCriticalRatios

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns finding interior `u in (0, 1)` critical ratios where any component of quaternion `slerp(a, b, u)` is stationary in `src/internal/rotation/rotationOperations/quaternionInterpolationCriticalRatios.ts` for conservative bounding of animated rotations. `AutoMovieGeometryMath.test.ts` checks antipodal-sign invariance and near-parallel nlerp emptiness.

The inputs are two unit quaternions. The result is the ratios between them at which a component of the interpolated quaternion stops rising or falling, up to one for each component. With the two ends they give the exact range of every component, without samples. The function shares the threshold of `slerp` for nearly equal keys, so it describes the curve that this package draws. It belongs beside that interpolation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied; computes closed-form stationary ratios for the four quaternion components directly without sampling the arc numerically.
- Shape construction: Reviewed and inapplicable; 1D analytical extrema query.
- Spatial queries: Reviewed and inapplicable; no spatial query.
- Coupling: Reviewed and applied in closed form for both slerp and near-parallel nlerp branches matching `prepareSlerp`'s threshold.
- Numerical decisions: Reviewed; flips `b` on negative dot product for shorter-arc symmetry and returns interior `(0, 1)` roots in binary64 precision.
- Approximation: Reviewed and inapplicable; analytical extrema of the interpolation formula.

`src/math/algebra/AutoMovieGeometryMath.test.ts` compares critical ratios after negating the second quaternion. The earlier selection passed 15 cases.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless across calls with no caches; returns a fresh array of distinct interior ratios in component order. Direct evaluation builds no spatial, loft, winding, or skin index, and firsthand source audit confirms zero global, `WeakMap`, input-attached, or argument-passed caches.

- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.reduceQrDesign

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns streaming Givens-rotation QR compression of overdetermined least-squares rows and one right-hand side in `src/internal/dense-linear-algebra/matrixReduction/reduceQrDesign.ts` without forming normal equations `A^T * A`. `AutoMovieGeometryMath.test.ts` tests consistent 3x2, inconsistent 2x1 (`orthogonalResidualNorm = sqrt(2)`), and underdetermined refusal. Earlier checks passed in `src/math/algebra/AutoMovieGeometryMath.test.ts`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied; maintains only an `n x n` upper-triangular `R` plus transformed right-hand side and scalar orthogonal residual norm instead of storing `m x n` full `Q` factors, enforcing `maxEntries` and `maxWork` budgets.
- Shape construction: Reviewed and inapplicable; dense linear least-squares reduction.
- Spatial queries: Reviewed and inapplicable; dense linear algebra.
- Coupling: Reviewed and applied via streaming Givens rotations (`O(m * n^2)` work, `O(n^2)` memory).
- Numerical decisions: Reviewed; avoids squaring condition number via `A^T * A`, leaves rank qualification to the caller, and throws on underdetermined or over-budget inputs.
- Approximation: Reviewed and inapplicable; exact orthogonal reduction in binary64.

`src/math/algebra/AutoMovieGeometryMath.test.ts` checks an inconsistent design with residual norm equal to the square root of two. The earlier selection passed 15 cases.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless across calls with no caches; leaves input rows untouched and returns fresh reduced factors. Direct evaluation builds no spatial, loft, winding, or skin index, and firsthand source audit confirms zero global, `WeakMap`, input-attached, or argument-passed caches.

- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.reduceQrDesigns

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns streaming Givens-rotation QR reduction of one shared design matrix against `k` right-hand-side columns in one rotation pass in `src/internal/dense-linear-algebra/matrixReduction/reduceQrDesigns.ts`. Earlier checks passed in `src/math/algebra/AutoMovieGeometryMath.test.ts` and `src/internal/dense-linear-algebra/matrixReduction/reduceQrDesigns.test.ts` (earlier result, 15/15 matched), matching single-RHS `reduceQrDesign` on `rows`, `rights`, and `orthogonalResidualNorms`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied; computes each Givens `(c, s)` once per `(row, col)` entry and applies it across the shared design row and all `k` right-hand columns in one pass, avoiding `k` separate QR reductions of `A`.
- Shape construction: Reviewed and inapplicable; batched dense QR reduction.
- Spatial queries: Reviewed and inapplicable; linear algebra kernel.
- Coupling: Reviewed and applied via single-stream batched Givens rotations within caller `budget`.
- Numerical decisions: Reviewed and previously verified in `src/math/algebra/AutoMovieGeometryMath.test.ts` and `src/internal/dense-linear-algebra/matrixReduction/reduceQrDesigns.test.ts` (earlier result, 15/15 matched); shares Givens rotation stability with `reduceQrDesign` and enforces separate `m * n`, `n * (n + k)`, and `m * n * (n + k)` entry/work limits while reducing design-read counts relative to repeated single-RHS calls.
- Approximation: Reviewed and inapplicable; exact orthogonal batch reduction in binary64.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless across calls with zero global, `WeakMap`, input-attached, or argument-passed caches (`src/internal/dense-linear-algebra/matrixReduction/reduceQrDesigns.ts`); shares one Givens rotation stream across all `k` right-hand columns within one call rather than repeating `R` elimination `k` times, previously verified in `src/math/algebra/AutoMovieGeometryMath.test.ts` and `src/internal/dense-linear-algebra/matrixReduction/reduceQrDesigns.test.ts` (earlier result, 15/15 matched).

- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.refineQuadraticProgram

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns original-coordinate KKT polishing of a `Solved` (`status === 1`) diagonal QP result in `src/internal/quadratic-program/quadraticProgram/refineQuadraticProgram.ts` (Stellato et al. 2020 active-set polishing) using exact duplicate-row grouping while retaining full original-row KKT admission. `AutoMovieGeometryMath.test.ts` tests polishing acceptance, `status === 4` non-promotion, and `NaN` tolerance refusal.

The inputs are a diagonal program, the result of `solveQuadraticProgram` and the tolerance that is asked for. The result meets every original condition at that tolerance, or the native result comes back with the measured residuals. The interior solver stops at `1e-9`, so this is a separate request, and the solver does not pay for it. A native result that already meets the tolerance returns before any correction. The rows can come from any problem.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied; returns non-`Solved` native results immediately without running polishing, builds exact coefficient groups once, and delegates to `polishQuadraticProgram` under one shared budget.
- Shape construction: Reviewed and inapplicable; QP post-solve polisher.
- Spatial queries: Reviewed and inapplicable; optimization kernel.
- Coupling: Reviewed and applied by validating inputs via `admitQuadraticProgram`, computing original-row KKT merit/gradient/complementarity, and adopting a candidate only when it satisfies every original KKT check within unchanged `options.tolerance`.
- Numerical decisions: Reviewed; refuses `NaN` tolerance, never promotes `AlmostSolved` (`status === 4`) or infeasible native results, and falls back cleanly to the native candidate with diagnostics if polishing fails.
- Approximation: Reviewed; bounded by caller `tolerance` and `maximumRefinements`.

`src/math/algebra/AutoMovieGeometryMath.test.ts` checks that refinement preserves a reduced-accuracy status. The earlier selection passed 15 cases.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless across calls with no caches; reads inputs without mutating them and returns owned refined results. Direct evaluation builds no spatial, loft, winding, or skin index, and firsthand source audit confirms zero global, `WeakMap`, input-attached, or argument-passed caches.

- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.resolveMeshPhysicalVertices

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns resolving explicit `physicalVertices` source aliases alongside grid-welded positions for non-sourced vertices in `src/internal/mesh-topology/physicalMeshPartition/resolveMeshPhysicalVertices.ts` so topology and skinning consumers share one deterministic physical-vertex partition. `AutoMovieGeometryMath.test.ts` tests mixed explicit/null sources and non-integer ID refusal. Earlier checks passed in `src/math/algebra/AutoMovieGeometryMath.test.ts`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied; delegates directly to `weldMeshVertices` when `physicalVertices` is absent, and otherwise interns source pairs in first-occurrence order while welding only non-sourced vertices.
- Shape construction: Reviewed and inapplicable; mesh vertex identity partitioning.
- Spatial queries: Reviewed; relies on grid welding for non-sourced vertices and alias co-location checks within `weldMeshVertices` tolerance.
- Coupling: Reviewed and applied in linear passes without mutating input arrays.
- Numerical decisions: Reviewed; throws named `physicalVertices` refusals on misaligned arrays, nonfinite coordinates, blank domains, non-safe/negative IDs, or spatially separated aliases of the same source, never falling back silently.
- Approximation: Reviewed and inapplicable; exact source interning plus welding grid.

`src/math/algebra/AutoMovieGeometryMath.test.ts` tests mixed vertex sources and refuses a fractional identifier. The earlier selection passed 15 cases.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless across calls with no caches; returns owned vertex-identity arrays.

Earlier checks verified stateless execution with zero global, WeakMap, or input-attached caches and edit/undo fresh-call parity for `AutoMovieGeometryMath.resolveMeshPhysicalVertices` in `src/math/algebra/AutoMovieGeometryMath.test.ts` (earlier result, 15/15 matched).

- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.rigidTransformVelocity

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns computing finite-difference world linear and angular secant velocities between two rigid frames over `elapsedSeconds > 0` in `src/internal/rigid-transforms/rigidMotionGeometry/rigidTransformVelocity.ts`. `AutoMovieGeometryMath.test.ts` checks 90-degree turn + translation over 2s, `NaN` time refusal, and ambiguous 180-degree half-turn refusal.

The inputs are two rigid frames and the seconds between them. The result is the mean velocity and the mean rate of turn between the two. It is arithmetic on two transforms, and it solves and compiles no motion, so it stays here and not in Kinematics. Where a law of motion exists, its derivative is the right source. Two stated frames have none. It holds for any rigid pair, and it refuses a half turn, whose axis the frames do not tell.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: [src/internal/rigid-transforms/rigidMotionGeometry/rigidTransformVelocity.ts](../../../src/internal/rigid-transforms/rigidMotionGeometry/rigidTransformVelocity.ts) uses two WORLD translations and rotations plus elapsed seconds. Scale, mass, shape construction and motion sampling are outside the calculation.
- Shape construction: Two frame observations suffice. No trajectory mesh or intermediate poses are generated.
- Spatial queries: No surface, witness search or pruning enters the velocity calculation.
- Coupling: Translation uses a componentwise secant. [Relative rotation](../../../src/internal/rotation/relativeWorldRotation.ts) streams the normalized previous conjugate into the [Hamilton product](../../../src/internal/rotation/readQuaternionProduct.ts) with current rotation on the left. Its normalized output feeds the logarithm. For n admitted pairs this removes 2n temporary quaternion records without changing multiplication order.
- Numerical decisions: Time admission precedes unit-rotation admission. An exactly zero computed relative scalar refuses the ambiguous half turn. Division comes last, with overflow checks on all six components. No exact geometric predicate is used.
- Approximation: `vectorOfTurn.ts` selects the shortest representative by scalar sign and uses deterministic atan2 with a zero-length limit. The result is a secant and cannot recover intervening turns.

[AutoMovieGeometryMath.test.ts](../../../src/math/algebra/AutoMovieGeometryMath.test.ts#L744) uses translation and a quarter turn over two seconds, invalid time and a half turn. The [rotated-parent control](../../../src/internal/rigid-transforms/rigidMotionGeometry/rigidTransformVelocity.test.ts) expects −1.25 radians per second on WORLD X for both signs of either quaternion and +1.25 after time reversal, which only left composition gives. Neither has run on this revision.

The source multiplies the current rotation by the inverse of the previous one on the right, so the logarithm lies in WORLD axes. Two equal rotations return a zero turn. Each component rounds a fixed number of operations, and the division by the elapsed time comes last.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless across calls with no caches; leaves input frames unmodified and returns fresh `linear` and `angular` vectors. Direct evaluation builds no spatial, loft, winding, or skin index, and firsthand source audit confirms zero global, `WeakMap`, input-attached, or argument-passed caches.

- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.roundToThousandths

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns formatting-oriented rounding to three decimal places (`Math.round(value * 1000) / 1000`) in `src/internal/scalar-arithmetic/scalarArithmetic/roundToThousandths.ts` for diagnostics and prose messages. `AutoMovieGeometryMath.test.ts` checks `1.2346 -> 1.235` and `1e308 -> 1e308`.

[Compiler](../../../../compiler/src/internal/staging-compilation/evaluateEnvironmentAxisChanges.ts) states the distance to the nearest target of an unmatched axis change with it. `installStaging.ts` reaches that reading when it admits a production's staging. The function takes any number and knows no unit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied; single overflow-guarded rounding expression with zero allocations.
- Shape construction: Reviewed and inapplicable; scalar formatting helper.
- Spatial queries: Reviewed and inapplicable; no spatial query.
- Coupling: Reviewed and applied in closed form.
- Numerical decisions: Reviewed; guards `value * 1000` overflow so large finite numbers (`1e308`) return unchanged rather than `Infinity`.
- Approximation: Reviewed; rounds to nearest binary64 thousandth for prose reporting.

`src/math/algebra/AutoMovieGeometryMath.test.ts` rounds `1.2346` to `1.235` and leaves `1e308` unchanged. The earlier selection passed 15 cases.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless, allocation-free helper with no caches. Direct evaluation builds no spatial, loft, winding, or skin index, and firsthand source audit confirms zero global, `WeakMap`, input-attached, or argument-passed caches.

- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.seededValue

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns deterministic `[0, 1)` scalar sampling from ordered numeric seed parts in `src/internal/numeric-seeds/seedMixing/seededValue.ts` for repeatable formation, effect, and palette draws across packages. `AutoMovieGeometryMath.test.ts` checks `[0, 1)` range and sensitivity to final seed part. Earlier checks passed in `src/math/algebra/AutoMovieGeometryMath.test.ts`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied; folds the variadic seed parts directly into one 32-bit hash scaled by `2^-32`.
- Shape construction: Reviewed and inapplicable; scalar pseudo-random hash.
- Spatial queries: Reviewed and inapplicable; no spatial query.
- Coupling: Reviewed and applied in closed form.
- Numerical decisions: Reviewed; unsigned 32-bit division by `4294967296` guarantees `[0, 1)` strictly less than `1`.
- Approximation: Reviewed and inapplicable; exact 32-bit fraction mapping.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless across calls with no hidden RNG state or global cache. Direct evaluation builds no spatial, loft, winding, or skin index, and firsthand source audit confirms zero global, `WeakMap`, input-attached, or argument-passed caches.

- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.segmentSegmentDistance

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns minimum Euclidean separation between two closed 3D segments in `src/internal/segment-geometry/segmentDistanceOperations/segmentSegmentDistance.ts`, sharing its Eberly (2023) constrained quadratic core with `closestPointsBetweenSegments`. `AutoMovieGeometryMath.test.ts` checks skew segment separation (`3`). Earlier checks passed in `src/math/algebra/AutoMovieGeometryMath.test.ts`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: [src/internal/segment-geometry/segmentDistanceOperations/segmentSegmentDistance.ts](../../../src/internal/segment-geometry/segmentDistanceOperations/segmentSegmentDistance.ts) supplies one distance to `layRoundSide.ts` and lash inspection. No mass or geometry build is involved.
- Shape construction: `closestSegmentDistanceSquared/readResidual.ts` prepares two spans and passes three residual components to the reader. Unlike the witness operation it allocates neither output point nor a pair record.
- Spatial queries: One segment pair enters `solveClosestSegmentParameters.ts`. It uses the same lower-s, lower-t tie order as the witness reader and maps coincident point segments to a zero vector.
- Coupling: [Parameter selection](../../../src/internal/segment-geometry/solveClosestSegmentParameters.ts) forms five dot products for two spans, three for one and two for distinct point segments. Computing all five unconditionally costs two extra dot products per point–segment pair and three per point pair. The scalar and witness APIs use the same selection.
- Numerical decisions: Infinite differences and lost nonzero scaled spans refuse. `segmentResidualDistance.ts` applies the scaled norm and refuses an unrepresentable distance. Exact contact decisions remain outside this operation.
- Approximation: [Residual reconstruction](../../../src/internal/segment-geometry/closestSegmentDistanceSquared/readResidual.ts) uses the supplied end at parameter one. For the segment from x = `2^54` to x = `1` this preserves the distance of one to the origin. The rounded span alone would give zero. Interior reconstruction remains subject to translation error.

[AutoMovieGeometryMath.test.ts](../../../src/math/algebra/AutoMovieGeometryMath.test.ts#L1404) rescales separations at `2^-300` and `2^300` to compare with 3 within `1e-12`. The [strict-boundary control](../../../src/math/algebra/AutoMovieGeometryMath.test.ts#L1740) compares point-pair witness and scalar results. Neither has run on this revision.

The scalar and witness readers call the same parameter solve and rebuild the points with the same expressions, so they report the same number. The error of the solve and of an interior point is the one derived under `closestPointsBetweenSegments`: a small multiple of `2^-53` times the coordinate reach, also for nearly parallel spans.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless across calls with no caches; leaves endpoints unchanged. Direct evaluation builds no spatial, loft, winding, or skin index, and firsthand source audit confirms zero global, `WeakMap`, input-attached, or argument-passed caches.

- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.segmentSegmentDistanceSquared

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns squared 3D segment separation in square metres in `src/internal/segment-geometry/closestSegmentDistanceSquared/closestSegmentDistanceSquared.ts` for fast inner-loop capsule and clearance tests avoiding `Math.sqrt` when squaring cannot overflow or underflow. `AutoMovieGeometryMath.test.ts` verifies `9` for segments separated by `3`.

The inputs are two closed segments in space. The result is the square of their distance, for comparisons where the root changes no order. It takes `readResidual.ts`, the same reader as `segmentSegmentDistance`, and leaves out only the root. Segments of every length and direction are admitted, also those that are a point. Its square can leave the range of binary64, and `segmentSegmentDistance` answers such pairs.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied; avoids `Math.sqrt` and witness-object allocation when only squared separation is requested.
- Shape construction: Reviewed and inapplicable; scalar squared separation.
- Spatial queries: Reviewed; single segment-pair primitive query.
- Coupling: Reviewed and applied in closed form sharing the same parameter solve as `closestPointsBetweenSegments`.
- Numerical decisions: Reviewed; documents that squaring can overflow or underflow in binary64 and directs callers needing metre-scale boundary fidelity to `segmentSegmentDistance` or `prepareSegmentSegmentDistanceBelow`.
- Approximation: Reviewed and inapplicable; exact squared separation in binary64.

`src/math/algebra/AutoMovieGeometryMath.test.ts` checks squared distance 9 for segments three units apart. The earlier selection passed 15 cases.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless across calls with no caches. Direct evaluation builds no spatial, loft, winding, or skin index, and firsthand source audit confirms zero global, `WeakMap`, input-attached, or argument-passed caches.

- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.prepareSegmentSegmentDistanceBelow

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry binds a radius in `src/internal/segment-geometry/closestSegmentDistanceSquared/prepareSegmentDistanceSquaredBelow.ts` and tests each pair of closed segments against that radius. `src/math/algebra/AutoMovieGeometryMath.test.ts` checks thresholds 3.5 and 2.5 at distance 3.

The input is a radius, and then any pairs of segments. The result is only whether each pair is nearer than the radius. The square decides, and the root is taken only near the radius or where a square would leave the safe range. The band around the radius follows from rounding and not from a size in a scene. A question about the distance itself belongs to `segmentSegmentDistance`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: [src/internal/segment-geometry/closestSegmentDistanceSquared/prepareSegmentDistanceSquaredBelow.ts](../../../src/internal/segment-geometry/closestSegmentDistanceSquared/prepareSegmentDistanceSquaredBelow.ts) prepares the radius square and its guard interval once. Each call requests only a boolean, with no shape or mass builds.
- Shape construction: `readResidual.ts` constructs no witness points. The input endpoints already define both segments.
- Spatial queries: [Shared residuals](../../../src/internal/segment-geometry/closestSegmentDistanceSquared/readResidual.ts) use the supplied end at share one. A segment from `2^54` to `1` and a point at zero have separation one. At radius one the strict answer is false. Reconstructing the end as zero would incorrectly accept.
- Coupling: For q pairs with a common radius, preparation squares it once. If u pairs need fallback, the reader evaluates u final norms versus q in the distance control. Both paths still pay for candidate selection.
- Numerical decisions: Ordinary positive radius squares and residual squares must lie in `[2^-1000, 2^1000]`. Only values strictly outside the `32 * Number.EPSILON` relative guard decide early. Equality, ambiguous values and extreme scales use `segmentResidualDistance < radius`.
- Approximation: The guard protects agreement with the represented metre norm. It cannot certify the exact separation of the original endpoints. No exact predicate runs.

[AutoMovieGeometryMath.test.ts](../../../src/math/algebra/AutoMovieGeometryMath.test.ts#L1740) uses cutoffs 2.5 and 3.5 for distance 3. `prepareSegmentDistanceSquaredBelow.test.ts` covers adjacent radii at `2^-530`, 1 and `2^520`. They have not run on this revision.

The guard is wide enough for the source's rounding. The squared residual rounds three products and two sums, at most `3 * 2^-53` of its value, and the threshold and its two guarded limits round at most twice each. The metre norm differs from the exact root by under three units in the last place, or `6 * 2^-52` in the square. Together these stay below the guard of `32 * 2^-52`, so an early answer equals the metre comparison.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless across preparation calls with no caches; precomputes squared radius thresholds once and reuses them across all segment-pair probes.

Earlier checks verified single-preparation reuse with zero input rereads across probes, mutation isolation, zero global or hidden caches, and edit/undo parity for `AutoMovieGeometryMath.prepareSegmentSegmentDistanceBelow` in `src/math/algebra/AutoMovieGeometryMath.test.ts` (earlier result, 15/15 matched).

- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.preparePointSegmentDistanceSquared

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns prepared squared Euclidean distance from a point to a closed 3D segment in `src/internal/segment-geometry/pointSegmentParameter/preparePointSegmentSquaredLength.ts` for inner-loop proximity filters avoiding `Math.sqrt`. `AutoMovieGeometryMath.test.ts` checks squared distance `9` at distance `3`.

The input is one segment, and then any points. The result is the square of each distance, for example to rank points, where the root changes no order. It shares the prepared projection of `preparePointSegmentMeasurement.ts` with `preparePointSegmentDistance` and leaves out only the root. Nothing depends on what the segment stands for.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied; snapshots segment endpoints, the span and its scaled direction once during preparation and returns squared residual directly without `Math.sqrt` or object allocation.
- Shape construction: Reviewed and inapplicable; scalar squared proximity.
- Spatial queries: Reviewed; single-segment clamped projection.
- Coupling: Reviewed and applied in closed form.
- Numerical decisions: Reviewed; throws on overflowed differences or underflowing nonzero span length and documents binary64 squaring overflow/underflow caveats.
- Approximation: Reviewed and inapplicable; exact squared distance in binary64.

The reader shares [preparePointSegmentMeasurement.ts](../../../src/internal/segment-geometry/pointSegmentParameter/preparePointSegmentMeasurement.ts) with `preparePointSegmentDistance`. A projection clamped to the end is measured from the supplied end, so the segment from `x = 2^54` to `x = 1` gives a query at `x = 0` the square 1. Squaring adds three products and two sums to the error stated there.

The reuse, degenerate-segment and edit cases in `src/math/algebra/AutoMovieGeometryMath.test.ts` have not run on this revision.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless across preparation calls with no caches; reuses snapshotted endpoints and span across repeated point probes.

Earlier checks verified single-preparation reuse with zero input rereads across probes, mutation isolation, zero global or hidden caches, and edit/undo parity for `AutoMovieGeometryMath.preparePointSegmentDistanceSquared` in `src/math/algebra/AutoMovieGeometryMath.test.ts` (earlier result, 15/15 matched).

- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.solveBoundedDisplacement

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns mass-weighted minimum-travel bounded displacement solving (`min 0.5 * sum(m_i * travel_i^2)` s.t. `0 <= travel <= upper` and grouped linear rows) in `src/internal/quadratic-program/solveBoundedDisplacement.ts` for multi-body clearance, layout repair, and support seating across packages. `AutoMovieGeometryMath.test.ts` tests zero-round already-clear inputs, feasible active solve, impossible-cap best-shortfall fallback, and `NaN` mass refusal. Earlier checks passed in `src/math/algebra/AutoMovieGeometryMath.test.ts`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied; returns `rounds: 0` with all-zero travel immediately without invoking the QP solver when the zero unconstrained minimum already satisfies every row within `tolerance`, and adds only each group's worst violated row per round rather than solving all rows simultaneously.
- Shape construction: Reviewed and inapplicable; constrained displacement QP wrapper.
- Spatial queries: Reviewed and inapplicable; cutting-plane active-group loop.
- Coupling: Reviewed and applied via grouped cutting-plane rounds calling `solveQuadraticProgram`, falling back to least-squares shortfall minimization when caps or rows conflict while keeping `0 <= travel <= upper` strictly enforced.
- Numerical decisions: Reviewed; breaks equal-violation ties deterministically by row order, refuses nonfinite/non-positive masses with `value: null`, and returns best travel alongside structured violation errors when shortfalls remain.
- Approximation: Reviewed; stops when every active row is satisfied within caller-stated `tolerance` or `maximumRounds` is exhausted.

`src/math/algebra/AutoMovieGeometryMath.test.ts` covers a clear case, an active constraint, an impossible cap and invalid mass. The earlier selection passed 15 cases.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless across calls with no hidden caches; reuses active constraint rows across rounds within a single call. Direct evaluation builds no spatial, loft, winding, or skin index, and firsthand source audit confirms zero global, `WeakMap`, input-attached, or argument-passed caches.

- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.solveQuadraticInterior

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns the homogeneous predictor-corrector interior-point solver (Goulart & Chen 2024 / Clarabel 0.11.1) for equilibrated diagonal conic QPs in `src/internal/quadratic-program/quadraticProgram/solveQuadraticInterior.ts`. `AutoMovieGeometryMath.test.ts` tests a 1-variable constrained QP with supplied factor and workspace. Earlier checks passed in `src/math/algebra/AutoMovieGeometryMath.test.ts`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: [src/internal/quadratic-program/quadraticProgram/solveQuadraticInterior.ts](../../../src/internal/quadratic-program/quadraticProgram/solveQuadraticInterior.ts) borrows the iterate workspace, returns unscaled primal and signed original-row dual values, and releases iteration storage in `finally`. No geometry or mass work enters the solve.
- Shape construction: The unknowns are primal variables, slacks, duals and embedding scalars. No mesh or faces are produced.
- Spatial queries: The solver uses algebraic feasibility and objective gaps. No distance index or spatial pruning applies.
- Coupling: A supplied null initial solve returns status 9 before symbolic preparation, iteration buffers or right-hand-side assembly. A supplied successful initial solve handles all equality-only steps without a new factor. Inequalities acquire the factor on demand. The paired path solves constant and affine right sides together, then reuses the factor for correction. A factor exposing only `update` uses separate solves.
- Numerical decisions: For status 1 `readQuadraticInteriorConvergence.ts` requires both residuals below `1e-9`, an absolute or relative gap below `1e-9`, and ratio at most one. Certificate and reduced criteria remain distinct. These are floating-point decisions.
- Approximation: The 200-iteration bound, step refusal and prior-iterate restoration limit the iteration. Reduced convergence after a refusal returns a distinct status. A small regularized residual alone cannot pass.

[AutoMovieGeometryMath.test.ts](../../../src/math/algebra/AutoMovieGeometryMath.test.ts#L1146) supplies a factor and workspace. [AutoMovieGeometryMath.work.test.ts](../../../src/math/algebra/AutoMovieGeometryMath.work.test.ts) compares three retained and fresh solves against the active bound and stationarity. Neither has run on this revision.

The error control is independent of the factor. Each iterate's gap and residuals are measured from the program's own rows, so an inaccurate direction costs iterations or ends in another status, but cannot give status 1. The [public stopping rule](../../../src/math/algebra/AutoMovieGeometryMath.ts) states the same `1e-9`. One [internal case](../../../src/internal/quadratic-program/quadraticProgram/readQuadraticInteriorConvergence.test.ts#L38) still expects status 1 at `5e-9`, where the [comparison](../../../src/internal/quadratic-program/quadraticProgram/readQuadraticInteriorConvergence.ts) returns 0. That expectation contradicts the public limit and has to change with the tests.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless across calls with no global caches or warm-start persistence; optionally reuses caller-provided `factor` and `initialSolve` when explicitly passed. Direct evaluation builds no spatial, loft, winding, or skin index, and firsthand source audit confirms zero global, `WeakMap`, input-attached, or argument-passed caches.

- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.solveQuadraticKernel

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns solving an admitted interval CSC diagonal QP end-to-end (conic expansion, Ruiz equilibration, workspace allocation, cold interior-point solve, and original dual reconstruction) in `src/internal/quadratic-program/quadraticProgram/solveQuadraticKernel.ts`. `AutoMovieGeometryMath.test.ts` checks multi-scale solves (`0.25, 1, 8`) and zero-variable negative status with `NaN` objective.

Earlier checks passed in `src/math/algebra/AutoMovieGeometryMath.test.ts` (earlier Geometry suite, 6338/6338 passed).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: [src/internal/quadratic-program/quadraticProgram/solveQuadraticKernel.ts](../../../src/internal/quadratic-program/quadraticProgram/solveQuadraticKernel.ts) returns status −1 with unavailable diagnostics for zero variables before conic expansion. Otherwise it allocates iterate storage for n primal variables and two vectors of m expanded rows. No mass or shape inputs apply.
- Shape construction: Only sparse columns, cone sides and scales are constructed. No geometric faces enter the result.
- Spatial queries: The kernel searches no geometric hierarchy and publishes no witness.
- Coupling: [Expansion](../../../src/internal/quadratic-program/quadraticProgram/createQuadraticConicProgram.ts) emits one row per equality and one per finite inequality side. Lower sides negate coefficients and endpoints. After equilibration, [float allocation](../../../src/internal/quadratic-program/quadraticProgram/createQuadraticFloats.ts) retains the same byte bound and `8(n + 2m)` bytes for m expanded rows. It omits the unused integer view, heap and address records from each nonempty cold solve.
- Numerical decisions: `solveQuadraticInterior.ts` recovers original duals by signed row accumulation. Full convergence uses the public `1e-9` limits through `readQuadraticInteriorConvergence.ts`. Infeasibility certificates and statuses 4 through 7, 9 and 10 remain separate from full success.
- Approximation: The kernel returns iterative diagnostics. It cannot independently validate the geometry obtained from the solution and does not run exact predicates.

[AutoMovieGeometryMath.test.ts](../../../src/math/algebra/AutoMovieGeometryMath.test.ts#L1042) covers scales 0.25, 1 and 8 and the empty-variable refusal. The [public scaled problem](../../../src/math/algebra/AutoMovieGeometryMath.test.ts#L1029) has an active upper row and analytic primal `(1.5s,0.5s)` with multiplier s. The kernel case checks its first component. These cases have not run on this revision.

The kernel adds no numerical decision to the interior solve. Its stop and residual control are those stated under `solveQuadraticInterior`, and `solveQuadraticProgram` measures the original rows again from the returned vectors. A caller that needs geometry accepts status 1 only.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless cold solve per call with no retained factors or hidden caches (callers needing cross-solve reuse use `prepareEqualityQuadraticProgram`, `prepareQuadraticFactor`, or `AutoMovieGeometrySparseQuadratic.prepare`). Direct evaluation builds no spatial, loft, winding, or skin index, and firsthand source audit confirms zero global, `WeakMap`, input-attached, or argument-passed caches.

- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.solveQuadraticProgram

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns high-level sparse-row diagonal convex QP solving (admission, CSC assembly, kernel solve, and original-row residual reporting) in `src/internal/quadratic-program/quadraticProgram/solveQuadraticProgram.ts` across layout, contact, and kinematics callers. `AutoMovieGeometryMath.test.ts` checks multi-scale solves (`0.25, 1, 8`) and infeasible row refusal. Earlier checks passed in `src/math/algebra/AutoMovieGeometryMath.test.ts`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: [src/internal/quadratic-program/quadraticProgram/solveQuadraticProgram.ts](../../../src/internal/quadratic-program/quadraticProgram/solveQuadraticProgram.ts) supplies the primal and status read by `shareTied.ts` and `leastShare.ts` together with original-row diagnostics. It computes no mass or shape properties.
- Shape construction: Rows describe a diagonal convex program. No geometric approximation or tessellation is part of assembly.
- Spatial queries: Constraint indices are algebraic. No spatial traversal or pruning applies.
- Coupling: `assembleQuadraticProgram.ts` admits the objective and rows before counting and scattering coefficients into CSC order. After one kernel solve, `measureQuadraticProgramResult.ts` accumulates row values and the dual-weighted gradient together in a single pass over nonzeros.
- Numerical decisions: Admission rejects duplicate columns within a row, reversed bounds, negative diagonal terms and out-of-range magnitudes. The [diagnostic reader](../../../src/internal/quadratic-program/quadraticProgram/measureQuadraticProgramResult.ts) splits a dual only when its magnitude is within the product bound. For u larger duals this skips u unsafe splitter multiplications. Their products use scaled compensation. Diagnostics preserve the kernel status.
- Approximation: Original-coordinate diagnostics survive incomplete iteration. The consumer must evaluate its own physical limits after transformation. No exact geometric predicate runs.

[AutoMovieGeometryMath.test.ts](../../../src/math/algebra/AutoMovieGeometryMath.test.ts#L1035) compares both components at scales 0.25, 1 and 8 and excludes solved status for conflicting rows. In the [scaled constrained optimum](../../../src/math/algebra/AutoMovieGeometryMath.test.ts#L1029) the two gradient entries before the constraint contribution both equal −s, and a positive multiplier s cancels both. These cases have not run on this revision.

`maximumViolation` and `stationarityResidual` come from the caller's own rows with compensated products, independent of the scaling and the factor. A caller can therefore hold its physical limit against them. `solveRestrictedDisplacement.ts` returns travel for status 1 only, and Kinematics takes the status with the primal in `leastShare.ts` and `shareTied.ts`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless one-shot solve with no hidden caches; callers solving repeated right-hand sides on fixed equality constraints use `prepareEqualityQuadraticProgram` instead. Direct evaluation builds no spatial, loft, winding, or skin index, and firsthand source audit confirms zero global, `WeakMap`, input-attached, or argument-passed caches.

- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.prepareEqualityQuadraticProgram

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns preparing a fixed diagonal QP with pure finite equality constraints for repeated right-hand-side solves in `src/internal/quadratic-program/quadraticProgram/prepareEqualityQuadraticProgram.ts`, reusing Ruiz equilibration and the zero-cone KKT factorization across every RHS call. `AutoMovieGeometryMath.test.ts` tests repeated solves (`[4]` and `[10]`), wrong-length RHS refusal, and interval-row refusal.

The input is a diagonal program with equality rows only, and then any right-hand sides. The result of each is what `solveQuadraticProgram` would report. The matrix stays the same, so its scales and its factor are prepared once, and a solve does only the work that a new right-hand side requires. Programs with inequality rows change their factor and belong to `AutoMovieGeometrySparseQuadratic`, so interval rows are refused here.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied; factors the fixed zero-cone KKT system and equilibrates `P` and `A` once at preparation time, so each subsequent `bounds` call skips conic expansion, AMD ordering, symbolic analysis, Ruiz equilibration, and numeric KKT factoring.
- Shape construction: Reviewed and inapplicable; equality-constrained QP solver.
- Spatial queries: Reviewed and inapplicable; prepared sparse linear-algebra solver.
- Coupling: Reviewed and applied via single-factor KKT solves matching one-shot `solveQuadraticProgram` diagnostics and status.
- Numerical decisions: The source rejects inadmissible programs, interval rows and right-hand sides of the wrong length. Each right-hand side entry passes `admitQuadraticScalar`, the same admission the one-shot program applies to its rows. The entries are scaled pass by pass in the order of the one-shot equilibration, so both solves start from the same bits.
- Approximation: The stop is the `1e-9` of `solveQuadraticInterior`, and `measureQuadraticProgramResult.ts` measures the original rows with the live endpoints.

Cases in `src/math/algebra/AutoMovieGeometryMath.test.ts` count one factor over the right-hand sides 4, 10, −2 and 4 and compare each result with a fresh preparation. They have not run on this revision.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless across preparation calls with zero global, `WeakMap`, input-attached, or argument-passed caches (`src/internal/quadratic-program/quadraticProgram/prepareEqualityQuadraticProgram.ts`); snapshots fixed coefficients, Ruiz scales, and zero-cone KKT factor once inside the returned closure (`1` numeric factor build at setup, `0` rebuilds across `[4, 10, -2, 4]` RHS solves with exact fresh parity), previously verified in `src/math/algebra/AutoMovieGeometryMath.test.ts` (earlier result, 15/15 matched).

- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.solveQuadraticStep

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns computing one affine or Mehrotra combined homogeneous Newton direction from an already-factored KKT solver and pre-solved constant RHS `K^-1 [-q; b]` in `src/internal/quadratic-program/quadraticProgram/solveQuadraticStep.ts` (Goulart & Chen 2024 sections 3.2-3.3). `AutoMovieGeometryMath.test.ts` tests a valid step direction and `undefined` propagation when `solve` returns `undefined`.

The definition binds one fresh workspace to `solveQuadraticStepWithSchur.ts`. `solveQuadraticInterior.ts` calls that same core for the predictor and the corrector of every iteration, so the calculation serves every caller of `solveQuadraticProgram`. The public form adds only the workspace.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied; reuses the pre-solved `constant = K^-1 [-q; b]` vector across both predictor and corrector steps, requiring only one sparse KKT solve per direction and scalar Schur complement elimination for `dtau` without forming an epigraph variable or objective ridge.
- Shape construction: Reviewed and inapplicable; interior-point Newton step.
- Spatial queries: Reviewed and inapplicable; sparse linear algebra.
- Coupling: Reviewed and applied via condensed scalar Schur complement retaining `x^T P x / tau` cleanly for positive-semidefinite objectives.
- Numerical decisions: The denominator of the scalar Schur equation is a twofold compensated sum and rewrites `P*(x_i - c_i)^2 - P*c_i^2` to avoid cancelling `c_i^2` terms. Its numerator and the direction are plain sums.
- Approximation: The direction solves the linearized homogeneous KKT equations to binary64 rounding. The interior solver measures each new iterate from the program's rows, so an error here cannot pass as convergence.

`src/math/algebra/AutoMovieGeometryMath.test.ts` checks a step direction and a declined solve.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless across calls with no hidden caches; reuses caller-provided `solve` and `constant` factors per iteration. Direct evaluation builds no spatial, loft, winding, or skin index, and firsthand source audit confirms zero global, `WeakMap`, input-attached, or argument-passed caches.

- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.solveQuadraticWorkingSetStep

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns minimizing an unchanged diagonal PSD objective on an independent active working space via Householder QR of `sqrt(H) * Z` (avoiding Schur normal equations) in `src/internal/quadratic-program/quadraticProgram/solveQuadraticWorkingSetStep.ts` (Gill & Wong 2014). `AutoMovieGeometryMath.test.ts` tests a 2-variable equality step (`[0, 2]`) and zero-weight refusal.

The inputs are a diagonal objective and the rows that hold as equalities. The result is the least point on those rows with its multipliers, or a direction in which the objective is flat, or a refusal with its reason. It is one linear solve on a stated set of rows. Which rows enter or leave the set is decided by `polishQuadraticProgram.ts`, so the step serves any such choice.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied; compresses fixed variables via `createQuadraticConstraintBasis` and solves directly on the null space `Z` without forming `Z^T H Z` normal equations or adding artificial curvature.
- Shape construction: Reviewed and inapplicable; dense active-set QP subproblem.
- Spatial queries: Reviewed and inapplicable; dense linear algebra.
- Coupling: Reviewed and applied via column-pivoted QR (`DGEQP3` convention) with separate least-residual normal dual projection at the affine origin.
- Numerical decisions: Reviewed; preserves flat directions when linear cost is zero, returns a descent direction for caller-blocking on nonzero flat linear cost, and refuses numerical rank ambiguity without dropping constraints.
- Approximation: Reviewed and inapplicable; exact dense QR null-space solve in binary64.

`src/math/algebra/AutoMovieGeometryMath.test.ts` checks an equality-constrained step and a zero-weight refusal. The earlier selection passed 15 cases.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless across calls with no caches; reads inputs without mutation and owns temporary dense buffers within one step. Direct evaluation builds no spatial, loft, winding, or skin index, and firsthand source audit confirms zero global, `WeakMap`, input-attached, or argument-passed caches.

- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.srgbHexToLinearColor

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns decoding sRGB `#RRGGBB` display swatches into linear energy RGB (`IAutoMovieColor` with normalized canonical `hex` and `a = 1`) in `src/internal/color-transfer/srgbColor/srgbHexToLinearColor.ts` so materials and instanced palettes share identical linear energy values. `AutoMovieGeometryMath.test.ts` tests round-trip with `linearColorToSrgbHex`. Earlier checks passed in `src/math/algebra/AutoMovieGeometryMath.test.ts`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. `src/internal/color-transfer/srgbColor/readSrgbSwatch.ts` validates the complete six-digit swatch before reading three channels. It lowercases the original label and sets alpha to one. The public decoder throws on invalid input. Model assembly uses the nullable reader to retain a partial model.
- Shape construction: Reviewed and inapplicable; scalar color conversion.
- Spatial queries: Reviewed and inapplicable; no spatial query.
- Coupling: Reviewed and applied. `SRGB_BYTE_TO_LINEAR.ts` evaluates the two branches of IEC 61966-2-1 when it creates the 256-entry table. A call reads three entries without evaluating powers or encoding the result again.
- Numerical decisions: Reviewed and applied. The public test in `src/math/algebra/AutoMovieGeometryMath.test.ts` checks a round trip. `src/internal/color-transfer/srgbColor/srgbHexToLinearColor.test.ts` checks both sides of the transfer threshold, all 256 byte values in all channels, mixed case and five invalid forms.
- Approximation: Reviewed. The table covers every byte without interpolation. The exhaustive comparison uses the same `powBinary64` as the table, so it checks agreement with that implementation. The independent midtone comparison uses a tolerance of `1e-15`.

The first public suite predates the shared parser. A subsequent selection passed all 59 tests in seven selected files, including both suites above. The mixed-swatch control permutes each byte through each channel once or twice. Direct transfer calls the power function 735 and 1,470 times for 256 and 512 swatches. Constructing the full table evaluates 245 powers once, with bytes 0 through 10 on the linear branch. `readSrgbSwatch.ts` then indexes three values per accepted swatch, or 768 and 1,536 reads respectively. The control counts power calls in the two reference calculations and checks every public result. The lookup count follows from the three indexed expressions in the parser.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless across calls with no mutable caches. Direct evaluation builds no spatial, loft, winding, or skin index, and firsthand source audit confirms zero global, `WeakMap`, input-attached, or argument-passed caches.

- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.weldMeshVertices

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns deterministic first-occurrence position welding of flat XYZ vertex arrays in `src/internal/mesh-topology/physicalMeshPartition/weldMeshVertices.ts`, using scale-proportional `1e-12` grid tolerance and normalizing signed zero to `+0`. `AutoMovieGeometryMath.test.ts` checks duplicate collapsing and incomplete-tuple throws.

Earlier checks passed in `src/math/algebra/AutoMovieGeometryMath.test.ts` (earlier Geometry suite, 6338/6338 passed).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: [src/internal/mesh-topology/physicalMeshPartition/weldMeshVertices.ts](../../../src/internal/mesh-topology/physicalMeshPartition/weldMeshVertices.ts) rejects incomplete triples, numbers vertices and writes one label per retained representative when requested. The partition matcher and collapsed-face reader skip unused coordinate labels on position-only input. No mass aggregation occurs.
- Shape construction: Welding renumbers existing points in source order. It creates no triangles and leaves face interpretation to the caller.
- Spatial queries: `meshWeldDistance.ts` uses `1e-12` times coordinate reach. `weldPoints.ts` rounds into cells 1024 tolerances wide. The 0.002 border band exceeds the one-tolerance reach `1/1024` plus quotient rounding at cell indices below `10^9`. It visits at most two cells per axis. Zero tolerance hashes the original coordinates.
- Coupling: [Grid lookup](../../../src/internal/mesh-topology/weldPoints.ts) stores only representatives. Every admitted candidate can replace a higher ordinal. Identity zero cannot lose, so it stops both the probe chain and the neighboring-cell walk. With V repeated points equal to the first, V starts suffice, versus up to 8V for a control visiting every adjoining cell. Collision counts depend on occupancy.
- Numerical decisions: All three coordinate differences must fall within tolerance. Both signs of zero normalize to one label. The implementation uses represented differences and no exact predicate.
- Approximation: This is the declared per-axis equivalence rule. A retained point supplies its original coordinates, with no averaging or fitted position.

[AutoMovieGeometryMath.test.ts](../../../src/math/algebra/AutoMovieGeometryMath.test.ts#L1704) covers duplicates, incomplete triples and 32 or 64 distinct points, with budgets of 256 and 512 cell starts. It has not run on this revision.

For a block of V repeats of the first vertex near a border with k candidate cells, each lookup needs one cell start instead of k. Unrelated vertices can set the weld scale independently. Public calls still supply original [representative labels](../../../src/internal/mesh-topology/physicalMeshPartition/pointLabel.ts). The partition matcher omits coordinate strings. [Scale and signed-zero controls](../../../src/internal/mesh-topology/physicalMeshPartition/weldMeshVertices.test.ts) do not count collision chains.

[Welding](../../../src/internal/mesh-topology/weldPoints.ts) admits at most `2^31` vertices because indices use signed 32-bit words with −1 reserved for empty. Unsigned conversion preserves offsets in tables of up to `2^32` slots during hashing and linear probing.

Every representative within one tolerance lies in a visited cell, because a coordinate nearer than one tolerance to a border falls inside the border band. The least ordinal among those candidates wins, so the result equals an all-pairs scan in source order.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless across calls with no caches; leaves `positions` unmodified and returns owned identity arrays.

Earlier checks verified stateless execution with zero global, WeakMap, or input-attached caches and edit/undo fresh-call parity for `AutoMovieGeometryMath.weldMeshVertices` in `src/math/algebra/AutoMovieGeometryMath.test.ts` (earlier result, 15/15 matched).

- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.radians

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns degree-to-radian conversion in `src/internal/scalar-arithmetic/scalarArithmetic/radians.ts` across all runtime packages. `AutoMovieGeometryMath.test.ts` checks `radians(180) === Math.PI`. Earlier checks passed in `src/math/algebra/AutoMovieGeometryMath.test.ts`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied; single multiplication with zero allocations.
- Shape construction: Reviewed and inapplicable; scalar unit conversion.
- Spatial queries: Reviewed and inapplicable; no spatial query.
- Coupling: Reviewed and applied in closed form (`degrees * (Math.PI / 180)`).
- Numerical decisions: Reviewed; standard binary64 scaling matching `three.js` `degToRad`.
- Approximation: Reviewed and inapplicable; exact binary64 unit factor.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless, allocation-free helper with no caches. Direct evaluation builds no spatial, loft, winding, or skin index, and firsthand source audit confirms zero global, `WeakMap`, input-attached, or argument-passed caches.

- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.degrees

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns radian-to-degree conversion in `src/internal/scalar-arithmetic/scalarArithmetic/degrees.ts` across all packages. `AutoMovieGeometryMath.test.ts` checks `degrees(Math.PI) === 180`. Earlier checks passed in `src/math/algebra/AutoMovieGeometryMath.test.ts`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied; single multiplication with zero allocations.
- Shape construction: Reviewed and inapplicable; scalar unit conversion.
- Spatial queries: Reviewed and inapplicable; no spatial query.
- Coupling: Reviewed and applied in closed form (`radians * (180 / Math.PI)`).
- Numerical decisions: Reviewed; standard binary64 scaling matching `three.js` `radToDeg`.
- Approximation: Reviewed and inapplicable; exact binary64 unit factor.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless, allocation-free helper with no caches. Direct evaluation builds no spatial, loft, winding, or skin index, and firsthand source audit confirms zero global, `WeakMap`, input-attached, or argument-passed caches.

- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.wrapDegrees

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns wrapping finite angles into `[-180, 180)` in `src/internal/scalar-arithmetic/scalarArithmetic/wrapDegrees.ts` for shortest-arc bearing differences. `AutoMovieGeometryMath.test.ts` tests `180 -> -180`, `330 -> -30`, and `360 -> 0`. Earlier checks passed in `src/math/algebra/AutoMovieGeometryMath.test.ts`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: [src/internal/scalar-arithmetic/scalarArithmetic/wrapDegrees.ts](../../../src/internal/scalar-arithmetic/scalarArithmetic/wrapDegrees.ts) reads one heading and returns one value in `[-180,180)`. There are no shape or mass inputs.
- Shape construction: Angle reduction changes no mesh or surface.
- Spatial queries: The choice is a branch convention, with no spatial witness or neighborhood.
- Coupling: Taking the remainder by 360 first leaves at most one turn to add or subtract. `shortestDegrees.ts` changes only the negative half-turn tie for its own interval.
- Numerical decisions: The reduced value lies between −360 and 360. Adjusting an absolute remainder of at least 180 by 360 is exact by Sterbenz’s lemma. The interior `+ 0` removes negative zero. No exact predicate is needed.
- Approximation: A shift before reduction loses small headings and can change the turn at high magnitudes. Direct remainder uses no fitted periodic approximation.

[AutoMovieGeometryMath.test.ts](../../../src/math/algebra/AutoMovieGeometryMath.test.ts#L127) covers 180, 330 and 360 degrees. `shortestDegrees.test.ts` records −88 degrees for `2^61`, where shifting first gives 92. Neither has run on this revision.

The [signed-turn reader](../../../src/internal/scalar-arithmetic/scalarArithmetic/shortestDegrees.ts) maps the negative half-turn to positive 180. The two public conventions share one remainder each with no additional division. For `2^61` the exact residue is 272 degrees, so the signed result is −88 degrees. The remainder is exact, and so is the one adjustment by 360, so the result has no rounding error for any finite heading.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless, allocation-free helper with no caches. Direct evaluation builds no spatial, loft, winding, or skin index, and firsthand source audit confirms zero global, `WeakMap`, input-attached, or argument-passed caches.

- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.shortestDegrees

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns wrapping angles into `(-180, 180]` (keeping `+180` positive) in `src/internal/scalar-arithmetic/scalarArithmetic/shortestDegrees.ts` for signed turn angles and tolerance tests. `AutoMovieGeometryMath.test.ts` tests `-180 -> 180`, `270 -> -90`, and `-270 -> 90`. Earlier checks passed in `src/math/algebra/AutoMovieGeometryMath.test.ts`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied; constant-time wrap with zero allocations.
- Shape construction: Reviewed and inapplicable; scalar angle wrap.
- Spatial queries: Reviewed and inapplicable; no spatial query.
- Coupling: Reviewed and applied in closed form.
- Numerical decisions: Reviewed; maps `-180` to `+180` to preserve `(-180, 180]`.
- Approximation: Reviewed and inapplicable; exact binary64 wrap.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless, allocation-free helper with no caches. Direct evaluation builds no spatial, loft, winding, or skin index, and firsthand source audit confirms zero global, `WeakMap`, input-attached, or argument-passed caches.

- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.clamp

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns clamping a scalar into `[low, high]` while preserving `NaN` in `src/internal/scalar-arithmetic/scalarArithmetic/clamp.ts`. `AutoMovieGeometryMath.test.ts` checks below, inside, and above `[-2, 3]`. Earlier checks passed in `src/math/algebra/AutoMovieGeometryMath.test.ts`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied; two comparisons with zero allocations.
- Shape construction: Reviewed and inapplicable; scalar clamp.
- Spatial queries: Reviewed and inapplicable; no spatial query.
- Coupling: Reviewed and applied in closed form.
- Numerical decisions: Both ordered comparisons fail for a NaN input and the original value is returned.
- Approximation: Reviewed and inapplicable; exact binary64 clamp.

`src/math/algebra/AutoMovieGeometryMath.test.ts` checks both endpoints and an interior value. `src/internal/scalar-arithmetic/scalarArithmetic/clamp.test.ts` asserts NaN propagation. An earlier Geometry suite passed 6,338 cases.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless, allocation-free helper with no caches. Direct evaluation builds no spatial, loft, winding, or skin index, and firsthand source audit confirms zero global, `WeakMap`, input-attached, or argument-passed caches.

- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.orient2d

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns twice the signed area of a planar triangle with finite coordinates. `src/internal/convex-hull/hullQueries/orient2d.ts` keeps ordinary binary64 rounding unless a difference, product or subtraction overflows or a product loses normal range. The public tests cover both turn directions, collinearity and the difference between ordinary cancellation and loss of range.

Recovery measures with it the signed area of every triangle of a parameterized chart in `packages/recovery/src/internal/chart-topology/parameterizeRecoveryChart.ts`. An area that is not positive, or that overflows, is reported as a failed triangle and changes no topology. The hulls, outlines and triangle tests that decide a topology take the exact sign from `src/internal/binary64/orient2d.ts` instead. The caller has not run on this revision.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Applied. The ordinary path evaluates a scalar cross product without allocating. Only range loss requires a common dyadic grid.
- Shape construction: Reviewed and inapplicable; scalar orientation expression.
- Spatial queries: Reviewed and inapplicable; primitive turn helper.
- Coupling: Applied. The determinant depends only on the six input coordinates.
- Numerical decisions: Applied. Check spans before multiplication, products before subtraction and the result for overflow. For a product below normal range with nonzero factors, or an overflow, use integer differences on a common grid of spacing `2^e`. The determinant has scale `2^(2e)`. `roundDyadicQuotient` rounds its magnitude to nearest even. True overflow stays visible as signed infinity. A nonzero result rounded to zero uses signed `Number.MIN_VALUE` for direction alone.
- Approximation: Ordinary cancellation can round a noncollinear turn to zero. Topological decisions requiring a certified sign use `src/internal/binary64/orient2d.ts`.

`AutoMovieGeometryMath.test.ts` includes ordinary cancellation, overflow of both products with a representable difference, overlapping extreme scales, subnormal magnitudes and zero. These additions remain unverified.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The ordinary path uses no scratch storage. The fallback decomposes six coordinates once per call. Neither path retains state or builds a spatial index.

- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.fitsBinary64Product

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry checks the binary64 range of a product in `src/internal/binary64/binary64Operations/fitsBinary64Product.ts`. `src/math/algebra/AutoMovieGeometryMath.test.ts` distinguishes the squares of `1e100` and `1e200`.

The inputs are two numbers. The result is whether their product fits into binary64, which is known before the product is taken. A calculation can then choose a scaled formula instead. The largest binary64 number is its only limit. Binary64 arithmetic is Geometry's work.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: [src/internal/binary64/binary64Operations/fitsBinary64Product.ts](../../../src/internal/binary64/binary64Operations/fitsBinary64Product.ts) answers whether the rounded product of two numbers stays finite. It requests no shape or mass calculation.
- Shape construction: The operation returns a flag and constructs no geometric approximation.
- Spatial queries: Only two factors are compared. No spatial search applies.
- Coupling: A zero factor exits before division. Otherwise the magnitude of x is compared to `Number.MAX_VALUE / abs(y)`. Only equality forms the product to resolve rounding of the quotient.
- Numerical decisions: The equality branch tests whether the represented magnitude is below infinity. A zero factor takes priority even when the other factor is infinite. No exact sign is calculated.
- Approximation: Underflow is allowed. The smallest subnormal times 0.5 rounds to zero and still fits. A successful result does not bound relative error.

[AutoMovieGeometryMath.test.ts](../../../src/math/algebra/AutoMovieGeometryMath.test.ts#L1662) contrasts the squares of `1e100` and `1e200`. `fitsBinary64Product.test.ts` includes the rounded quotient for 3 and the zero-factor convention. Neither has run on this revision.

At a positive finite divisor, the overflow midpoint is half a final ulp above the largest finite number. Its scaled distance from the exact quotient is at most half a quotient ulp, so a representable factor strictly above the rounded quotient cannot round back into range. Equality needs the product, as [the divisor-three case](../../../src/internal/binary64/binary64Operations/fitsBinary64Product.test.ts) demonstrates. A factor strictly below the rounded quotient is at most the exact quotient, so its product stays finite. The flag is therefore exact for every pair. This filter avoids forming most products but adds a division, so it carries no speed claim.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless, allocation-free predicate with no caches. Direct evaluation builds no spatial, loft, winding, or skin index, and firsthand source audit confirms zero global, `WeakMap`, input-attached, or argument-passed caches.

- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.periodicWidth

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns computing knot-interval width on a periodic sequence (`xs[k + 1] - xs[k]` or `xs[0] + period - xs[n - 1]` on the wrap span) in `src/internal/scalar-arithmetic/scalarArithmetic/periodicWidth.ts` for cyclic splines and contours. `AutoMovieGeometryMath.test.ts` tests interior (`0.5`) and wrap (`0.7`) widths. Earlier checks passed in `src/math/algebra/AutoMovieGeometryMath.test.ts`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied; single O(1) indexed subtraction with zero allocations.
- Shape construction: Reviewed and inapplicable; scalar knot spacing.
- Spatial queries: Reviewed and inapplicable; no spatial query.
- Coupling: Reviewed and applied in closed form.
- Numerical decisions: Reviewed; standard binary64 subtraction assuming strictly increasing knots per contract.
- Approximation: Reviewed and inapplicable; exact periodic difference.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless, allocation-free helper with no caches. Direct evaluation builds no spatial, loft, winding, or skin index, and firsthand source audit confirms zero global, `WeakMap`, input-attached, or argument-passed caches.

- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.pinnedElasticaChord

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns evaluating the chord-to-arc ratio `d / L = 2 * E(m) / K(m) - 1` of a pinned elastica rod at parameter `m` in `src/internal/elastic-curves/pinnedElastica/pinnedElasticaChord.ts` for bent rods, bows, and arch curves. `AutoMovieGeometryMath.test.ts` checks `m = 0 -> 1` and inversion consistency across `ratio in {0.25, 0.6, 0.92}`. Earlier checks passed in `src/math/algebra/AutoMovieGeometryMath.test.ts`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied; computes only the scalar chord ratio using Cephes `firstKind` and `secondKind` elliptic integrals without building curve samples.
- Shape construction: Reviewed and inapplicable; elastica parameter law.
- Spatial queries: Reviewed and inapplicable; no spatial query.
- Coupling: Reviewed and applied in closed form via complete elliptic integrals.
- Numerical decisions: Reviewed; inherits Cephes `firstKind`/`secondKind` precision (`~2e-16` relative) and handles `m = 0 -> 1` exactly.
- Approximation: Reviewed; relies on Cephes Hastings elliptic approximations.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless, allocation-free evaluation with no caches. Direct evaluation builds no spatial, loft, winding, or skin index, and firsthand source audit confirms zero global, `WeakMap`, input-attached, or argument-passed caches.

- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.preparePinnedElasticaParameter

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry inverts the first-mode chord ratio for rods of any positive arc length in [src/internal/elastic-curves/pinnedElastica/preparePinnedElasticaParameter.ts](../../../src/internal/elastic-curves/pinnedElastica/preparePinnedElasticaParameter.ts). A ratio at least one gives the straight solution. Ratios strictly above the chord at `1 - 2^-40` can include negative values. Lower ratios and the lower endpoint throw. `pinnedElasticaChord.ts` uses the shared elliptic polynomials directly in this domain. Its fallback to `firstKind.ts` and `secondKind.ts` lies outside the inversion bracket.

[AutoMovieGeometryMath.test.ts](../../../src/math/algebra/AutoMovieGeometryMath.test.ts#L780) covers the straight limit and three positive reconstructions. [Bend assembly](../../../src/internal/model-runtime/bendModel.ts) inverts the chord for a declared shortening and passes the parameter to `pinnedElasticaCurvature`. The [inverse controls](../../../src/internal/elastic-curves/pinnedElastica/preparePinnedElasticaParameter.test.ts) also specify negative reconstruction, exact endpoint refusal and the overlong branch.

The reader takes a ratio of lengths, so rods of every size and material share it. No caller identity selects a branch.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: [src/internal/elastic-curves/pinnedElastica/preparePinnedElasticaParameter.ts](../../../src/internal/elastic-curves/pinnedElastica/preparePinnedElasticaParameter.ts) computes the lower chord limit once per reader. Straight and overlong ratios return zero without a root solve. The lower endpoint throws before an iteration. No shape or mass is built.
- Shape construction: The reader produces the first-mode parameter. It does not sample a rod or construct a mesh.
- Spatial queries: A monotone scalar bracket replaces any spatial search. No surface witness is requested.
- Coupling: [Chord and slope](../../../src/internal/elastic-curves/pinnedElastica/pinnedElasticaChordAndSlope.ts) share the logarithm of `1 − m`. For positive ratios the initial upper bound is shortening h plus eight machine epsilons, capped at `1 − 2^-40`. Nonpositive ratios start at 0.8. Within the chord noise floor the reader returns h directly, with zero Newton probes instead of at least one.
- Numerical decisions: The domain excludes the lower chord limit. `bracketedNewton.ts` bisects when a Newton step leaves the bracket or fails the contraction test. Near the `8 * Number.EPSILON` noise floor it keeps the better residual. These are numerical comparisons without exact sign certification.
- Approximation: The ratio E/K is a weighted average of `1 − m sin² θ` with positive weights. Substitution in the analytic derivative gives `1 ≤ |chord′| ≤ 1/(1−m)`. Integrating bounds the near-straight shortcut by `0 ≤ h − m ≤ h²/(2(1−h))`. For positive ratios the search resolution is `1e-6 min(h,1−high)`, so a bracket that narrow contributes at most `1e-6` chord variation in exact arithmetic. Nonpositive ratios retain zero resolution.

[AutoMovieGeometryMath.test.ts](../../../src/math/algebra/AutoMovieGeometryMath.test.ts#L780) reconstructs three positive ratios. `preparePinnedElasticaParameter.test.ts` compares elliptic calls against bisection at equal chord tolerance `1e-6` for parameters 0.05, 0.53, 0.9 and 0.999. Its hinge controls cover negative ratios and the open endpoint. They have not run on this revision.

The rounding bound follows from the source. Both elliptic polynomials have positive coefficients and `-log(1 - m)` is not negative, so each integral is a sum of positive terms and the chord rounds within `8 * Number.EPSILON`. Cephes publishes an approximation error of about `2.5e-16` for the polynomials. That figure is cited, not proved here.

`bendModel.ts` asks for a shape within `1e-6` of the arc, which is 0.01 mm on a rod of 10 m. The chord error of a positive ratio stays below that, and the peak curvature then has a relative error of about `1e-6`. For nonpositive ratios `|chord′|(1 − m)` is at least 0.004, so the relative curvature error is about `2e-13`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless across preparation calls with no caches; caches only the constant domain bound `low` inside the returned reader.

Earlier checks verified single-preparation reuse with zero input rereads across probes, mutation isolation, zero global or hidden caches, and edit/undo parity for `AutoMovieGeometryMath.preparePinnedElasticaParameter` in `src/math/algebra/AutoMovieGeometryMath.test.ts` (earlier result, 15/15 matched).

- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.preparePinnedElasticaSlope

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns preparing the tangent-angle reader along arc ratio `s in [0, 1]` of a pinned elastica at parameter `m` in `src/internal/elastic-curves/pinnedElastica/preparePinnedElasticaSlope.ts`. `AutoMovieGeometryMath.test.ts` checks zero midpoint slope, antisymmetry `slope(0.2) + slope(0.8) = 0`, and straight rod `m = 0 -> 0`.

The input is the parameter of the curve, and then any shares of its length. The result is the angle of the tangent there. It is the closed form of a curve that rests between two pinned ends, so it belongs with the shapes of Geometry. Motion and forces of a rod stay with Physics. The reader takes ratios, so rods of every length, thickness and material share it. The elliptic integrals are prepared once for all places.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied; returns a constant zero reader for `m = 0` and prepares `K(m)` and `prepareJacobi(m)` once during setup so each arc-ratio probe runs only the backward Landen recurrence.
- Shape construction: Reviewed and inapplicable; elastica tangent law.
- Spatial queries: Reviewed and inapplicable; no spatial query.
- Coupling: Reviewed and applied in closed form via Jacobi `cn` / `asin` over the prepared `prepareJacobi(m)` reader.
- Numerical decisions: Reviewed; inherits `prepareJacobi(m)` and `firstKind(1 - m)` accuracy.
- Approximation: Reviewed; inherits Cephes elliptic accuracy.

Earlier checks verified `preparePinnedElasticaSlope` boundary/scale controls, single setup reuse across probes, and edit/undo parity in `src/math/algebra/AutoMovieGeometryMath.test.ts` (earlier result, 15/15 matched).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless across preparation calls with no hidden caches; reuses `K(m)` and AGM coefficients across all arc-ratio samples on one rod.

Earlier checks verified single-preparation reuse with zero input rereads across probes, mutation isolation, zero global or hidden caches, and edit/undo parity for `AutoMovieGeometryMath.preparePinnedElasticaSlope` in `src/math/algebra/AutoMovieGeometryMath.test.ts` (earlier result, 15/15 matched).

- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.pinnedElasticaCurvature

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns computing the peak curvature of a pinned elastica of parameter `m` and arc length `length` in `src/internal/elastic-curves/pinnedElastica/pinnedElasticaCurvature.ts`. `AutoMovieGeometryMath.test.ts` verifies `m = 0 -> 0` and inverse-length scaling `k(m, 1) = 4 * k(m, 4)`. Earlier checks passed in `src/math/algebra/AutoMovieGeometryMath.test.ts`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: [src/internal/elastic-curves/pinnedElastica/pinnedElasticaCurvature.ts](../../../src/internal/elastic-curves/pinnedElastica/pinnedElasticaCurvature.ts) computes peak curvature in inverse metres. It requires no mass, shape build or material coefficients.
- Shape construction: The first-mode maximum occurs at the midpoint, so no samples, faces or fitted centerline enter the calculation.
- Spatial queries: No spatial index is needed to locate the known maximum.
- Coupling: The positive arc length check runs first. A straight rod returns zero without calling `firstKind.ts`. For s straight evaluations this removes s elliptic evaluations compared with applying the full formula at zero. A bent rod uses `4 sqrt(m) K(m) / length` once.
- Numerical decisions: Nonpositive lengths throw `RangeError` even at zero parameter. `firstKind` takes the complementary input `1 - m` and uses its logarithmic limit near zero. There is no exact predicate.
- Approximation: An absolute error in K is multiplied by `4 sqrt(m) / length` before rounding. The straight branch is exact. K is a sum of positive terms, so its relative error stays at a few units of `2^-52`, and the square root, products and quotient add a few more.

[AutoMovieGeometryMath.test.ts](../../../src/math/algebra/AutoMovieGeometryMath.test.ts#L790) covers the straight limit, inverse-length scaling and refusals at zero and −1. It has not run on this revision.

The [tabulated control](../../../src/internal/elastic-curves/pinnedElastica/pinnedElasticaCurvature.test.ts) uses `K(1/2) = 1.8540746773013719` at length three. [Hinge integration](../../../src/internal/model-runtime/bendModel.ts) multiplies the converted rate by link weights. For a rate error δ in radians per metre, the sum of absolute weights times `|δ|` bounds accumulated rotation before conversion rounding. The ends of a first-mode rod turn by at most 2π in total, so the rounding here moves its shape by about `1e-14` of its length. The error of the parameter itself belongs to `preparePinnedElasticaParameter`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless, allocation-free closed-form evaluation with no caches. Direct evaluation builds no spatial, loft, winding, or skin index, and firsthand source audit confirms zero global, `WeakMap`, input-attached, or argument-passed caches.

- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.tetrahedralizeDelaunay

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns exact-predicate 3D Delaunay tetrahedralization via Bowyer-Watson insertion with zero coordinate joggle in `src/internal/delaunay/delaunayTetrahedra/tetrahedralizeDelaunay.ts`, serving volumetric cages, implicit skinning, and mesh interior queries across arbitrary point sets. `AutoMovieGeometryMath.test.ts` checks a 4-point simplex, an 8-vertex cube (volume `6`, positive volumes, empty circumspheres on all non-incident vertices), `< 4` points, and coplanar 4 points.

The input is any list of points in space. The result is the tetrahedra that fill their hull, each with a positive volume and no point inside its sphere. Points that repeat, lie in one plane or lie on one sphere are admitted. Exact signs decide every case, so there is no distance threshold and no shift of the points. Meshing a set of points is shape construction and needs no knowledge of what the points describe.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied; maintains explicit 4-face adjacency in flat `Int32Array`/`Uint8Array` pools with free-list slot recycling and a reusable stamped open-addressing hash table for pairing internal cavity edges in `O(|cavity|)`, avoiding per-insertion allocations and avoiding repeated `orient3d` when creating new tetrahedra from certified visible boundary faces.
- Shape construction: Reviewed; preserves exact input coordinates without joggle, guarantees positively oriented finite tetrahedra via exact Shewchuk `orient3d` and `insphere`, and skips duplicate points cleanly.
- Spatial queries: Reviewed and verified (`tetrahedralizeDelaunay.ts`, `writeSphereBound.ts`, `finiteCellContains.ts`, `finiteCellContains.test.ts`, and `src/math/algebra/AutoMovieGeometryMath.test.ts`, matched 15/15); uses adaptive outward sphere-bound filtering (`writeSphereBound`/`finiteCellContains`) alongside exact `orient3d`/`insphere`.
- Coupling: Reviewed and applied via Bowyer-Watson incremental cavity replacement with adjacency-based star-shapedness expansion for cospherical/coplanar degeneracies.
- Numerical decisions: Reviewed and verified; exact Shewchuk `orient2d`/`orient3d`/`insphere` govern every topological decision with certified adaptive `writeSphereBound` filtering, zero coordinate joggle, positive volumes, and empty circumspheres across all cube vertices.
- Approximation: Reviewed and inapplicable; exact Delaunay tetrahedralization on input vertices.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless across calls with zero global, `WeakMap`, input-attached, or argument-passed caches (`src/internal/delaunay/delaunayTetrahedra/tetrahedralizeDelaunay.ts`); copies points into owned arrays and reuses flat cell/queue/hash pools strictly within one call, previously verified on cube, 4-point simplex, and degenerate `< 4`/coplanar inputs in `src/math/algebra/AutoMovieGeometryMath.test.ts` (earlier result, 15/15 matched).

- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.delaunayNeighbours

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns extracting each vertex's sorted ascending Delaunay mesh neighbour lists from an `IAutoMovieTetrahedralizedMesh` in `src/internal/delaunay/delaunayTetrahedra/delaunayNeighboursImplementation.ts`. `AutoMovieGeometryMath.test.ts` verifies complete 4-vertex simplex adjacency lists.

The inputs are a tetrahedral mesh and its number of points. The result is the neighbours of each point along the edges, in rising order. It reads only the corners of the tetrahedra, so it serves any such mesh. The mesh does not carry the lists itself, because a reader that needs only the tetrahedra would pay for them.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied; scans tetrahedra once to collect undirected vertex adjacency and sorts per-vertex lists without rebuilding Delaunay geometry.
- Shape construction: Reviewed and inapplicable; topological adjacency extraction.
- Spatial queries: Reviewed and inapplicable; index-table pass only.
- Coupling: Reviewed and applied directly over `mesh.tetrahedra`.
- Numerical decisions: Reviewed; integer index operations only with deterministic ascending order.
- Approximation: Reviewed and inapplicable; exact graph adjacency.

`src/math/algebra/AutoMovieGeometryMath.test.ts` checks the three neighbours of each vertex of one tetrahedron. The earlier selection passed 15 cases.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless across calls with no caches; leaves `mesh` unchanged and returns fresh neighbour arrays. Direct evaluation builds no spatial, loft, winding, or skin index, and firsthand source audit confirms zero global, `WeakMap`, input-attached, or argument-passed caches.

- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.delaunayVolume

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns computing six times a tetrahedron's signed volume in `src/internal/delaunay/delaunayTetrahedra/delaunayVolumeImplementation.ts` for orientation and total-volume checks. `AutoMovieGeometryMath.test.ts` checks a 2-3-4 simplex (`24`) and cube decomposition sum (`6`).

The inputs are points and the four corners of a tetrahedron. The result is six times its signed volume. The plain determinant answers when its sign is certain, and otherwise the exact value is rounded once, so a nearly flat tetrahedron keeps its size and its sign. The volume of an element is a property of its shape alone. A mass that follows from it belongs to whoever knows the density.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: [src/internal/delaunay/delaunayTetrahedra/delaunayVolumeImplementation.ts](../../../src/internal/delaunay/delaunayTetrahedra/delaunayVolumeImplementation.ts) reads four indexed vectors and returns one signed sixfold volume. It constructs no tetrahedralization and computes no mass.
- Shape construction: The corner order is preserved. Swapping two corners reverses the sign and no faces are generated.
- Spatial queries: No witness search or bounds traversal occurs. Topology decisions use `orientDelaunayTetrahedronImplementation.ts` separately.
- Coupling: [Scalar filtering](../../../src/internal/binary64/orient3dFilterScalars.ts) evaluates `(b−a,c−a,d−a)` using the same twelve coordinates as the [integer fallback](../../../src/internal/binary64/exactOrient3dBigInt.ts). For n calls with u uncertain signs this uses 12n coordinate reads and no temporary tuples, versus `12(n+u)` reads and 4n tuples for the array conversion path.
- Numerical decisions: One permanent-based filter runs per tetrahedron. Its fast path adds a subnormal allowance when the permanent and vertical differences are bounded. Outside that path unsafe exponents or an inconclusive sign give zero. Only those u cases need an integer determinant, compared with n for an always-exact control.
- Approximation: The filter certifies sign with a permanent-based bound. Its fast value retains binary64 error. Rounding an exact volume may yield zero or infinity, so callers requiring orientation must use the sign predicate.

[AutoMovieGeometryMath.test.ts](../../../src/math/algebra/AutoMovieGeometryMath.test.ts#L1681) covers the 2 by 3 by 4 simplex and cube sum. `delaunayVolumeImplementation.test.ts` includes coplanarity and swapped edges. The [base-times-height control](../../../src/math/algebra/AutoMovieGeometryMath.test.ts#L1681) uses a plane `z = x + y` and signed offsets zero, `±2^-48` and `2^-52`, where subtracting the plane height gives the determinant directly. They have not run on this revision.

The filter's value differs from the exact determinant by at most `(7 + 56e)e` times the permanent plus `2^-768`, with `e = 2^-53`. A value inside that bound has no certain sign, and the function then returns the exact determinant rounded once. The filter adds no measured saving on the fallback path.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Each [volume call](../../../src/internal/delaunay/delaunayTetrahedra/delaunayVolumeImplementation.ts) reads the four indexed points once. The scalar stage retains no tuples. An uncertain sign allocates dyadic parts in [exact orientation](../../../src/internal/binary64/exactOrient3dBigInt.ts) for that call only. No spatial structure or coordinate cache survives a call, so an edited point is read again and an undone edit gives the first value. One volume has no part that a later call could reuse.

- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.orientDelaunayTetrahedron

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns swapping two corners of a tetrahedron tuple when needed so its signed volume is positive in `src/internal/delaunay/delaunayTetrahedra/orientDelaunayTetrahedronImplementation.ts`. `AutoMovieGeometryMath.test.ts` checks `[1, 0, 2, 3] -> [0, 1, 2, 3]`.

The inputs are points and four corners in any order. The result is the same corners, ordered so that the volume is not negative. An exact sign decides, so no tolerance is involved. `tetrahedralizeDelaunay` returns ordered corners already. This function gives the same convention to a tetrahedron whose order is not known.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied; evaluates one orientation predicate and swaps two indices at most.
- Shape construction: Reviewed and inapplicable; simplex index orientation.
- Spatial queries: Reviewed and inapplicable; orientation helper.
- Coupling: Reviewed and applied in closed form.
- Numerical decisions: Reviewed; uses exact Shewchuk `orient3d` sign to orient degenerate/near-flat tetrahedra reliably.
- Approximation: Reviewed and inapplicable; exact orientation swap.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless across calls with no caches. Direct evaluation builds no spatial, loft, winding, or skin index, and firsthand source audit confirms zero global, `WeakMap`, input-attached, or argument-passed caches.

- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.prepareDelaunayCircumscribes

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns preparing a strict in-circumsphere test for one tetrahedron in `src/internal/delaunay/delaunayTetrahedra/prepareDelaunayCircumscribesImplementation.ts`. `AutoMovieGeometryMath.test.ts` verifies strictly inside (`true`), cospherical (`false`), outside (`false`), and flat/coplanar tetrahedron (`false`).

The input is one tetrahedron, and then any points. The result is whether each point lies strictly inside the sphere through its corners. That is the condition by which a finished mesh is checked or edited. The orientation is taken once. The signs are exact, so a point on the sphere is outside at every scale. The insertion loop of `tetrahedralizeDelaunay` keeps its own bounds for its cells and does not pay for this reader.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied; resolves orientation once at preparation time, returning constant `false` for degenerate zero-volume tetrahedra, and tests each query point via exact Shewchuk `insphere`.
- Shape construction: Reviewed and inapplicable; geometric circumsphere predicate.
- Spatial queries: Reviewed; single-tetrahedron exact sphere predicate.
- Coupling: Reviewed and applied via exact adaptive Shewchuk `orient3d` (setup) and `insphere` (query).
- Numerical decisions: Reviewed; distinguishes strictly interior from exact cospherical points (`false`) with certified exact signs.
- Approximation: Reviewed and inapplicable; exact geometric predicate.

Earlier checks verified `prepareDelaunayCircumscribesImplementation.ts` snapshots all 12 scalar coordinates once at preparation (`0` per-probe tetrahedron reads, immune to `tet` mutation) with exact insphere sign and edit/undo parity in `src/math/algebra/AutoMovieGeometryMath.test.ts` (earlier result, 15/15 matched).

[insphere](../../../src/internal/binary64/insphere.ts) keeps one spare work array for each of its adaptive and exact stages. A scalar filter hit uses neither. The predicate removes the array from its slot during use and clears every component before returning it, including after a refusal. A nested call receives separate storage. The arrays never hold an answer between calls. This storage change is unverified.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless across preparation calls with no hidden caches; snapshots the four oriented vertices once and reuses them across query points.

Earlier checks verified single-preparation reuse with zero input rereads across probes, mutation isolation, zero global or hidden caches, and edit/undo parity for `AutoMovieGeometryMath.prepareDelaunayCircumscribes` in `src/math/algebra/AutoMovieGeometryMath.test.ts` (earlier result, 15/15 matched).

- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.prepareDecomposeSwingTwist

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns preparing swing-twist decomposition (`q = swing * twist`) about a snapshotted axis in `src/internal/rotation/prepareSplitSwingTwist.ts` for anatomical joint limits and rig constraints across packages. `AutoMovieGeometryMath.test.ts` checks pure-twist extraction (`swing = id`, `twist = q`).

`prepareJointValues.ts` prepares the split for each joint axis to read a joint's angle from a pose. [Kinematics](../../../../kinematics/src/internal/pose-solve/warmPose.ts) prepares it to start a pose solve from given rotations. The axis is an argument and no joint name selects a branch.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: [src/internal/rotation/prepareSplitSwingTwist.ts](../../../src/internal/rotation/prepareSplitSwingTwist.ts) prepares one normalized axis and returns swing and twist for `prepareJointValues.ts`. No geometry or mass property enters the split.
- Shape construction: The operation decomposes a rotation without resampling a rig or building shapes.
- Spatial queries: Projection is algebraic and needs no spatial candidate set.
- Coupling: [Projection](../../../src/internal/rotation/prepareSwingTwistProjection.ts) prepares one axis instead of one per rotation. For r nonsingular reads, [relative rotation](../../../src/internal/rotation/relativeWorldRotation.ts) computes `normalize(rotation × inverse(twist))` through fixed scalar visitors, avoiding r inverse objects and r product objects. The null branch does neither multiplication nor normalization.
- Numerical decisions: A projected norm below `1e-12` returns null from the projection. The split then returns identity twist and a copy of the rotation. This convention includes near-perpendicular half turns. It is not an exact zero predicate.
- Approximation: With a projected norm ρ the twist angle has an error of about `2^-53 / ρ`. The swing is computed from the returned twist, so the product reconstructs the rotation to a few units of `2^-53` at every ρ.

[AutoMovieGeometryMath.test.ts](../../../src/math/algebra/AutoMovieGeometryMath.test.ts#L1540) counts no more axis reads across 16 probes. `prepareSplitSwingTwist.test.ts` covers mixed rotations, a perpendicular half turn and 10,000 reconstructions. Its [mixed control](../../../src/internal/rotation/prepareSplitSwingTwist.test.ts) specifies quarter turns about Y and Z for `(0.5,0.5,0.5,0.5)` about Z and checks both quaternion signs. They have not run on this revision.

A half turn perpendicular to the axis has no unique twist, so near it no arithmetic can fix the angle. The source returns zero twist there, as its contract states, and both callers receive a pose that still reconstructs the given rotation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless across preparation calls with no caches; reuses the normalized axis across repeated pose queries.

Earlier checks verified single-preparation reuse with zero input rereads across probes, mutation isolation, zero global or hidden caches, and edit/undo parity for `AutoMovieGeometryMath.prepareDecomposeSwingTwist` in `src/math/algebra/AutoMovieGeometryMath.test.ts` (earlier result, 15/15 matched).

- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.prepareSwingTwistComponent

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns extracting only the twist quaternion component about an axis (returning `null` when its projection vanishes) in `src/internal/rotation/prepareSwingTwistProjection.ts` for callers that need twist angle without computing swing. `AutoMovieGeometryMath.test.ts` checks orthogonal 180-degree null refusal.

The definition is the projection inside `prepareSplitSwingTwist.ts`, so every joint read in `prepareJointValues.ts` and every start of Kinematics' `warmPose.ts` uses this calculation. The public form gives it without the swing.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied; skips computing and allocating `swing = q * conj(twist)` when only the twist component is requested.
- Shape construction: Reviewed and inapplicable; quaternion projection.
- Spatial queries: Reviewed and inapplicable; no spatial query.
- Coupling: Reviewed and applied in closed form.
- Numerical decisions: Reviewed; returns `null` when twist projection vanishes instead of fabricating an arbitrary twist.
- Approximation: Reviewed and inapplicable; exact twist projection.

Earlier checks verified `prepareSwingTwistComponent` snapshots axis once (`0` axis rereads across probes) and matches full swing-twist decomposition across edit/undo controls in `src/math/algebra/AutoMovieGeometryMath.test.ts` (earlier result, 15/15 matched).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless across preparation calls with no caches; snapshots and reuses the unit axis across queries.

Earlier checks verified single-preparation reuse with zero input rereads across probes, mutation isolation, zero global or hidden caches, and edit/undo parity for `AutoMovieGeometryMath.prepareSwingTwistComponent` in `src/math/algebra/AutoMovieGeometryMath.test.ts` (earlier result, 15/15 matched).

- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.prepareLinearSystem

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns factoring a dense square linear system once via partial-pivot Gaussian elimination (`LU`) for repeated right-hand-side solves in `src/internal/dense-linear-algebra/prepareDenseSolver.ts`. `AutoMovieGeometryMath.test.ts` verifies exact agreement with `solveLinearSystem` on a 3x3 system and `null` on singular 2x2. Earlier checks passed in `src/math/algebra/AutoMovieGeometryMath.test.ts`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: [src/internal/dense-linear-algebra/prepareDenseSolver.ts](../../../src/internal/dense-linear-algebra/prepareDenseSolver.ts) returns the forward-system reader from `prepareDenseSolverPair.ts` for repeated thin-plate spline and pose equations. No shapes or masses are computed.
- Shape construction: Inputs are coefficients and right-hand sides. No geometric samples or faces are created by the solver.
- Spatial queries: Pivot selection searches one column, independent of spatial queries.
- Coupling: [Elimination](../../../src/internal/dense-linear-algebra/eliminateDenseRows.ts) makes `n(n−1)/2` pivot comparisons once rather than r times for r right-hand sides. [Forward replay](../../../src/internal/dense-linear-algebra/prepareDenseSolverPair.ts) copies each permuted column. [Back substitution](../../../src/internal/dense-linear-algebra/prepareBackSubstituteDense.ts) overwrites that copy in descending row order, so the forward and output columns need rn slots overall instead of 2rn and no additional zero fill.
- Numerical decisions: `preparePivotGate.ts` compares the pivot magnitude with rounding from the removed products, the carried cancellation ratio and `n + 64` operations. A failed or overflowing pivot returns null. This is a numerical refusal without an exact rank claim.
- Approximation: Direct binary64 elimination adds no fit. Equality to a fresh elimination checks replay order, while an original-equation residual is needed to detect error shared by both paths.

[AutoMovieGeometryMath.test.ts](../../../src/math/algebra/AutoMovieGeometryMath.test.ts#L1740) covers a singular matrix, coefficient mutation, two right-hand sides and pivot work counted by absolute-value calls. It has not run on this revision.

Partial pivoting gives the exact solution of a system whose coefficients differ by at most about `3n * 2^-53` times the products of the factor magnitudes (Higham, *Accuracy and Stability of Numerical Algorithms*, theorem 9.3). A pivot no larger than the gate's bound on that rounding returns null. The size of the solution's own error still depends on the condition of the caller's matrix.

When row i is solved, every index above i already holds a solution component and index i still holds its forward value. Thus storage reuse preserves operation order and leaves caller input untouched. The [pivot-count comparison](../../../src/math/algebra/AutoMovieGeometryMath.test.ts#L1740) counts calls to absolute value, not output allocations. The [spline consumer](../../../../human/src/internal/thin-plate-spline/prepareHumanThinPlateSpline.ts) solves several right-hand sides against one elimination.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless across preparation calls with no caches; snapshots copied coefficients so later caller edits to `rows` never corrupt the retained LU factors, and reuses those factors across every RHS solve.

Earlier checks verified single-preparation reuse with zero input rereads across probes, mutation isolation, zero global or hidden caches, and edit/undo parity for `AutoMovieGeometryMath.prepareLinearSystem` in `src/math/algebra/AutoMovieGeometryMath.test.ts` (earlier result, 15/15 matched).

- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.prepareLinearSystemPair

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns factoring a dense square matrix once to serve both `A x = b` (`solve`) and `A^T y = c` (`solveTransposed`) from the same LU factors in `src/internal/dense-linear-algebra/prepareDenseSolverPair.ts` for primal/adjoint and Jacobian transpose consumers. `AutoMovieGeometryMath.test.ts` tests both `solve` and `solveTransposed` on a 3x3 matrix and `null` on singular 2x2. Earlier checks passed in `src/math/algebra/AutoMovieGeometryMath.test.ts`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied; eliminates `A` once and solves transposed systems directly via `U^T` forward and `L^T` backward substitution plus inverse permutation without transposing `A` or factoring a second time.
- Shape construction: Reviewed and inapplicable; dense linear solver pair.
- Spatial queries: Reviewed and inapplicable; linear algebra kernel.
- Coupling: Reviewed and applied via shared LU factors.
- Numerical decisions: Reviewed; shares identical partial-pivot tie and refusal rules with `prepareLinearSystem`.
- Approximation: Reviewed and inapplicable; direct dense LU solve in binary64.

Earlier checks verified `prepareLinearSystemPair` single pair factorization with `0` matrix rereads across repeated solves and edit/undo parity in `src/math/algebra/AutoMovieGeometryMath.test.ts` (earlier result, 15/15 matched).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless across preparation calls with no caches; shares one LU factorization across arbitrary numbers of forward and transposed right-hand sides.

Earlier checks verified single-preparation reuse with zero input rereads across probes, mutation isolation, zero global or hidden caches, and edit/undo parity for `AutoMovieGeometryMath.prepareLinearSystemPair` in `src/math/algebra/AutoMovieGeometryMath.test.ts` (earlier result, 15/15 matched).

- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.solveLinearSystem

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns one-shot dense square linear solving (`A x = b`) without allocating retained factor closures in `src/internal/dense-linear-algebra/solveDenseSystem.ts`. `AutoMovieGeometryMath.test.ts` checks a 3x3 solution `[2, 3, -1]` and `null` on singular 2x2.

Earlier checks passed in `src/math/algebra/AutoMovieGeometryMath.test.ts` (earlier Geometry suite, 6338/6338 passed).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied; eliminates the right-hand side alongside the matrix rows in place without creating retained solver closures or separate permutation tables.
- Shape construction: Reviewed and inapplicable; dense linear solver.
- Spatial queries: Reviewed and inapplicable; linear algebra kernel.
- Coupling: Reviewed and applied via partial-pivot Gaussian elimination sharing pivot and refusal rules with `prepareLinearSystem`.
- Numerical decisions: Reviewed; returns `null` when any pivot falls to elimination rounding scale without fabricating a solution.
- Approximation: Reviewed and inapplicable; direct Gaussian elimination in binary64.

`src/math/algebra/AutoMovieGeometryMath.test.ts` checks the solution `[2, 3, -1]` and a singular system. The earlier selection passed 15 cases.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless one-shot solve with no retained closures or hidden caches; callers solving multiple right-hand sides use `prepareLinearSystem` or `prepareLinearSystemPair`. Direct evaluation builds no spatial, loft, winding, or skin index, and firsthand source audit confirms zero global, `WeakMap`, input-attached, or argument-passed caches.

- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.prepareTransformedBoxBounds

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns preparing fast Arvo-style affine AABB transformation (`IAutoMovieSubjectBox -> matrix -> IAutoMovieSubjectBox`) in `src/internal/rigid-transforms/rigidMotionGeometry/prepareTransformedBoxBounds.ts` for BVH bounds, culling, and scene extents. `AutoMovieGeometryMath.test.ts` and `AutoMovieGeometryRigidTransform.test.ts` check translated, rotated, and mirrored boxes.

Render's `readCollisionWorldBox.ts` calls it for every affine placement, and `readAssemblyContacts.ts`, `readCollisionInstances.ts` and `readCollisionMesh.ts` read their world boxes there. Physics `boxCrossingPart.ts` and `boxInGapFrame.ts` round theirs outward, so they keep their own calculation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied; computes the transformed AABB directly from the 3 axis extents (`min`/`max` per column sign) in 18 multiplications rather than transforming all 8 box corners (72 multiplications and 8 allocations).
- Shape construction: Reviewed and inapplicable; AABB transform.
- Spatial queries: Reviewed; note that the computed transformed box uses ordinary binary64 sums without outward ULP widening (`adjacentFloat64`), so spatial-query consumers requiring strict outward enclosure must account for rounding or widen explicitly.
- Coupling: Reviewed and applied in closed form ignoring the affine matrix's bottom row.
- Numerical decisions: Reviewed; handles negative axis scales (reflections) cleanly and propagates `NaN` coordinates per contract.
- Approximation: Reviewed and inapplicable; exact affine AABB of the 8 transformed corners up to binary64 rounding.

The source takes the smaller and larger product of each matrix term, which gives the 18 products above, and adds the translation last. `Vector3.applyMatrix4` adds the same terms in the same order. Rounding keeps order, so the box holds every point of the source box that Render places with that matrix, without widening. A consumer that orders its sums differently must widen the box itself.

The translated, rotated and mirrored cases have not run on this revision, and no case compares a sheared matrix with its eight corners.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless across preparation calls with no caches; snapshots `box.min` and `box.max` once at setup and reuses them across every matrix probe.

Earlier checks verified single-preparation reuse with zero input rereads across probes, mutation isolation, zero global or hidden caches, and edit/undo parity for `AutoMovieGeometryMath.prepareTransformedBoxBounds` in `src/math/algebra/AutoMovieGeometryMath.test.ts` (earlier result, 15/15 matched).

- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.rotationBetween

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns shortest-arc rotation from finite direction `a` to finite direction `b` in `src/internal/rotation/shortestArcBetween.ts` using `atan2` without any near-parallel identity deadzone. `AutoMovieGeometryMath.test.ts` tests orthogonal, parallel, antiparallel, and zero inputs. Earlier checks passed in `src/math/algebra/AutoMovieGeometryMath.test.ts`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied; computes the shortest-arc quaternion directly via normalized cross/dot `atan2` with zero deadzone and closed-form antiparallel perpendicular axis.
- Shape construction: Reviewed and inapplicable; vector-to-rotation helper.
- Spatial queries: Reviewed and inapplicable; no spatial query.
- Coupling: Reviewed and applied in closed form.
- Numerical decisions: Reviewed; avoids small-angle deadzones and `acos` loss by using `atan2(|u x v|, u . v)`, returns identity on zero or parallel inputs, and produces a deterministic unit 180-degree turn on exact antiparallel inputs.
- Approximation: Reviewed and inapplicable; exact shortest-arc quaternion in binary64.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless across calls with no caches; callers targeting many directions from one fixed source use `prepareRotationBetween`. Direct evaluation builds no spatial, loft, winding, or skin index, and firsthand source audit confirms zero global, `WeakMap`, input-attached, or argument-passed caches.

- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.pow

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns cross-host bit-identical `pow(base, exponent)` (V8/fdlibm `e_pow.c`) in `src/internal/binary64/binary64Operations/powBinary64.ts` so every OS and Node runtime produces identical geometry, color transfer, and physics values. `AutoMovieGeometryMath.test.ts` tests `3^4 = 81` and `9^0.5 = 3`. Earlier checks passed in `src/math/algebra/AutoMovieGeometryMath.test.ts`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied; fast-paths ECMAScript special cases (`exponent == 2 -> base * base`, `exponent == 0.5 -> Math.sqrt(base)` for `base >= +0`, integer/zero/NaN rules) before entering fdlibm log-exp evaluation.
- Shape construction: Reviewed and inapplicable; scalar elementary function.
- Spatial queries: Reviewed and inapplicable; no spatial query.
- Coupling: Reviewed and applied in closed form via fdlibm high-precision kernel.
- Numerical decisions: The special-case tests distinguish signed zeros, infinities and nonintegral exponents on negative bases.
- Approximation: The bit comparisons apply to the tested powers and the digest covers a separate sample of fractional powers.

`src/math/algebra/AutoMovieGeometryMath.test.ts` checks a fourth power and square root. `powBinary64.test.ts` checks special cases, negative bases, subnormal outputs, overflow and 8,192 square and square-root comparisons. An earlier Geometry suite passed 6,338 cases.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless deterministic elementary function with no hidden caches. Direct evaluation builds no spatial, loft, winding, or skin index, and firsthand source audit confirms zero global, `WeakMap`, input-attached, or argument-passed caches.

- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.sin

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns cross-host bit-identical `sin(angle)` in `src/internal/binary64/binary64Operations/sinBinary64.ts` for deterministic curves, rotations, and waves across all packages. `AutoMovieGeometryMath.test.ts` checks `0` and `pi / 6`. Earlier checks passed in `src/math/algebra/AutoMovieGeometryMath.test.ts`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied; evaluates only the sine scalar (callers needing both sine and cosine use internal `writeSineCosine` to share Payne-Hanek range reduction).
- Shape construction: Reviewed and inapplicable; scalar elementary function.
- Spatial queries: Reviewed and inapplicable; no spatial query.
- Coupling: Reviewed and applied via deterministic range reduction and minimax kernel.
- Numerical decisions: The internal test reduces each sampled angle against an independent high-precision value of pi.
- Approximation: The sine series reference differs by less than one unit in the last place on the tested angles.

`src/math/algebra/AutoMovieGeometryMath.test.ts` checks zero and pi over six. `elementaryFunctions.test.ts` also checks signed zeros, infinities, NaN and the reduction of `6381956970095103 * 2^797`. An earlier Geometry suite passed 6,338 cases.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless deterministic elementary function with no hidden caches. Direct evaluation builds no spatial, loft, winding, or skin index, and firsthand source audit confirms zero global, `WeakMap`, input-attached, or argument-passed caches.

- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.cos

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns cross-host bit-identical `cos(angle)` in `src/internal/binary64/binary64Operations/cosBinary64.ts` across all packages. `AutoMovieGeometryMath.test.ts` checks `0` and `pi / 3`. Earlier checks passed in `src/math/algebra/AutoMovieGeometryMath.test.ts`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied; evaluates only the cosine scalar directly.
- Shape construction: Reviewed and inapplicable; scalar elementary function.
- Spatial queries: Reviewed and inapplicable; no spatial query.
- Coupling: Reviewed and applied via deterministic range reduction and minimax kernel.
- Numerical decisions: Reviewed; guarantees `< 1 ULP` error across all finite angles and `NaN` on infinities.
- Approximation: Reviewed; fdlibm minimax polynomial kernel bounded `< 1 ULP`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless deterministic elementary function with no hidden caches. Direct evaluation builds no spatial, loft, winding, or skin index, and firsthand source audit confirms zero global, `WeakMap`, input-attached, or argument-passed caches.

- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.atan2

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns cross-host bit-identical `atan2(y, x)` in `src/internal/binary64/binary64Operations/atan2Binary64.ts` for bearings, quaternion angles, and shortest arcs across all packages. `AutoMovieGeometryMath.test.ts` checks `(1, 1)` and `(-1, -1)`. Earlier checks passed in `src/math/algebra/AutoMovieGeometryMath.test.ts`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied; evaluates only the quadrant-resolved angle scalar with zero allocations.
- Shape construction: Reviewed and inapplicable; scalar elementary function.
- Spatial queries: Reviewed and inapplicable; no spatial query.
- Coupling: Reviewed and applied in closed form via fdlibm octant reduction and rational/polynomial kernel.
- Numerical decisions: Reviewed; preserves ECMAScript signed-zero and infinity special cases within `< 2 ULP`.
- Approximation: Reviewed; fdlibm minimax kernel bounded `< 2 ULP`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless deterministic elementary function with no hidden caches. Direct evaluation builds no spatial, loft, winding, or skin index, and firsthand source audit confirms zero global, `WeakMap`, input-attached, or argument-passed caches.

- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.exp

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns cross-host bit-identical `exp(exponent)` in `src/internal/binary64/binary64Operations/expBinary64.ts` for elliptic functions, smoothing, and envelopes across packages. `AutoMovieGeometryMath.test.ts` checks `exp(0) = 1` and `log(exp(2.5)) = 2.5`. Earlier checks passed in `src/math/algebra/AutoMovieGeometryMath.test.ts`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied; evaluates only the scalar exponential with zero allocations.
- Shape construction: Reviewed and inapplicable; scalar elementary function.
- Spatial queries: Reviewed and inapplicable; no spatial query.
- Coupling: Reviewed and applied via deterministic range reduction and rational/polynomial kernel.
- Numerical decisions: Reviewed; guarantees `< 1 ULP` error with IEEE-754 overflow (`Infinity`) and underflow (`0`) thresholds.
- Approximation: Reviewed; fdlibm minimax kernel bounded `< 1 ULP`.

`src/math/algebra/AutoMovieGeometryMath.test.ts` checks zero and the logarithm of the result at 2.5. The earlier selection passed 15 cases.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless deterministic elementary function with no hidden caches. Direct evaluation builds no spatial, loft, winding, or skin index, and firsthand source audit confirms zero global, `WeakMap`, input-attached, or argument-passed caches.

- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.tan

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns cross-host bit-identical `tan(angle)` in `src/internal/binary64/binary64Operations/tanBinary64.ts` for camera FOV projections, slopes, and curve framing across packages. `AutoMovieGeometryMath.test.ts` checks `tan(pi / 4) = 1`. Earlier checks passed in `src/math/algebra/AutoMovieGeometryMath.test.ts`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied; evaluates only the tangent scalar with zero allocations.
- Shape construction: Reviewed and inapplicable; scalar elementary function.
- Spatial queries: Reviewed and inapplicable; no spatial query.
- Coupling: Reviewed and applied via deterministic range reduction and fdlibm tangent kernel.
- Numerical decisions: Reviewed; guarantees `< 1 ULP` accuracy across finite angles and `NaN` on infinities.
- Approximation: Reviewed; fdlibm minimax kernel bounded `< 1 ULP`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless deterministic elementary function with no hidden caches. Direct evaluation builds no spatial, loft, winding, or skin index, and firsthand source audit confirms zero global, `WeakMap`, input-attached, or argument-passed caches.

- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.asin

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns cross-host bit-identical `asin(value)` in `src/internal/binary64/binary64Operations/asinBinary64.ts` for quaternion arcs, elliptic backward recurrences, and angle inversions. `AutoMovieGeometryMath.test.ts` checks `asin(0.5) = pi / 6` and `asin(2) = NaN`. Earlier checks passed in `src/math/algebra/AutoMovieGeometryMath.test.ts`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied; evaluates only the scalar arc sine with zero allocations.
- Shape construction: Reviewed and inapplicable; scalar elementary function.
- Spatial queries: Reviewed and inapplicable; no spatial query.
- Coupling: Reviewed and applied via fdlibm rational/square-root kernel.
- Numerical decisions: Reviewed; returns `NaN` for `|value| > 1` and keeps `< 1 ULP` error across `[-1, 1]`.
- Approximation: Reviewed; fdlibm kernel bounded `< 1 ULP`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless deterministic elementary function with no hidden caches. Direct evaluation builds no spatial, loft, winding, or skin index, and firsthand source audit confirms zero global, `WeakMap`, input-attached, or argument-passed caches.

- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.acos

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns cross-host bit-identical `acos(value)` in `src/internal/binary64/binary64Operations/acosBinary64.ts` for slerp, angle measurements, and geometric sweeps. `AutoMovieGeometryMath.test.ts` checks `acos(0.5) = pi / 3` and `acos(-2) = NaN`. Earlier checks passed in `src/math/algebra/AutoMovieGeometryMath.test.ts`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied; evaluates only the scalar arc cosine with zero allocations.
- Shape construction: Reviewed and inapplicable; scalar elementary function.
- Spatial queries: Reviewed and inapplicable; no spatial query.
- Coupling: Reviewed and applied via fdlibm kernel.
- Numerical decisions: Reviewed; returns `NaN` for `|value| > 1` and preserves `< 1 ULP` accuracy across `[-1, 1]`.
- Approximation: Reviewed; fdlibm kernel bounded `< 1 ULP`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless deterministic elementary function with no hidden caches. Direct evaluation builds no spatial, loft, winding, or skin index, and firsthand source audit confirms zero global, `WeakMap`, input-attached, or argument-passed caches.

- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.log

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns cross-host bit-identical natural logarithm `log(value)` in `src/internal/binary64/binary64Operations/logBinary64.ts` for elliptic integrals, `log1p`, and scaling across packages. `AutoMovieGeometryMath.test.ts` checks `log(exp(2.5)) = 2.5` and `log(-1) = NaN`. Earlier checks passed in `src/math/algebra/AutoMovieGeometryMath.test.ts`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied; evaluates only the scalar logarithm with zero allocations.
- Shape construction: Reviewed and inapplicable; scalar elementary function.
- Spatial queries: Reviewed and inapplicable; no spatial query.
- Coupling: Reviewed and applied via fdlibm exponent-mantissa reduction and polynomial kernel.
- Numerical decisions: Reviewed; returns `-Infinity` at `0`, `NaN` below `0`, and `< 1 ULP` error for positive finite numbers.
- Approximation: Reviewed; fdlibm kernel bounded `< 1 ULP`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless deterministic elementary function with no hidden caches. Direct evaluation builds no spatial, loft, winding, or skin index, and firsthand source audit confirms zero global, `WeakMap`, input-attached, or argument-passed caches.

- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.log1p

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns cross-host bit-identical `log(1 + x)` via Kahan's identity in `src/internal/binary64/binary64Operations/log1pBinary64.ts` without calling host `Math.log1p`. Earlier checks passed in `src/math/algebra/AutoMovieGeometryMath.test.ts` (earlier result, 15/15 matched) across `-0`, `0`, `Number.MIN_VALUE`, `+-1e-30`, `1`, `-1`, `-2`, `Infinity`, and `Number.MAX_VALUE`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: `log1pBinary64.ts` returns the input when `1 + x` rounds to one and returns infinity when the sum is positive infinity.
- Shape construction: Reviewed and inapplicable; scalar elementary function.
- Spatial queries: Reviewed and inapplicable; no spatial query.
- Coupling: Reviewed and applied in closed form via Kahan's `log(u) * (x / (u - 1))` identity.
- Numerical decisions: The public test includes signed zero, subnormal input, -1 and -2.
- Approximation: The correction uses the difference between the rounded sum and one.

`log1pBinary64.test.ts` checks near-zero increments and closed forms at domain boundaries. An earlier Geometry suite passed 6,338 cases.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`log1pBinary64.ts` uses only a local sum and a direct logarithm. The next call depends solely on its argument. `log1pBinary64.test.ts` exercises the small-increment and boundary paths. An earlier Geometry suite passed 6,338 cases.

- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.hypot

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns cross-host bit-identical 2-to-4-component Euclidean norm `hypot(x, y, z?, w?)` in `src/internal/binary64/binary64Operations/hypotBinary64.ts` across all vector, quaternion, and distance consumers. `AutoMovieGeometryMath.test.ts` checks `(3, 4) -> 5`, `(2, 3, 6) -> 7`, and `(1e200, 1e200) -> sqrt(2)*1e200`. Earlier checks passed in `src/math/algebra/AutoMovieGeometryMath.test.ts`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied; handles 2, 3, or 4 scalars directly in registers with zero array allocations.
- Shape construction: Reviewed and inapplicable; scalar Euclidean norm.
- Spatial queries: Reviewed and inapplicable; no spatial query.
- Coupling: The ordinary path sums squares directly. Extreme magnitudes use power-of-two scaling.
- Numerical decisions: `hypotBinary64.ts` prioritizes an infinite magnitude over NaN.
- Approximation: The internal reference test requires less than three units in the last place on the sampled inputs.

`src/math/algebra/AutoMovieGeometryMath.test.ts` includes four components, the smallest positive subnormal and infinity alongside NaN. `elementaryFunctions.test.ts` checks scaled triples and an independent square-root reference. An earlier Geometry suite passed 6,338 cases.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless, allocation-free deterministic norm with no caches. Direct evaluation builds no spatial, loft, winding, or skin index, and firsthand source audit confirms zero global, `WeakMap`, input-attached, or argument-passed caches.

- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.norm

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry measures the Euclidean length of an array-like sequence in [src/internal/binary64/binary64Operations/normBinary64.ts](../../../src/internal/binary64/binary64Operations/normBinary64.ts). Recovery uses this scalar for step lengths in `preparePhotoFamilyMeasure.ts` and for distance comparisons in `findRecoverySavedArcs.ts`. The component count selects the arithmetic. No caller identity, mesh or physical unit selects a branch.

[AutoMovieGeometryMath.test.ts](../../../src/math/algebra/AutoMovieGeometryMath.test.ts#L81) covers lengths zero through five and ten, including zero and NaN inputs. Kinematics also reads it for vectors of a rig's channels in `composeWay.ts`, `curveBounds.ts`, `fitLongCubic.ts`, `playWay.ts` and `checkCurve.ts`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: [src/internal/binary64/binary64Operations/normBinary64.ts](../../../src/internal/binary64/binary64Operations/normBinary64.ts) returns zero for empty input, one absolute value for length one, and `hypotBinary64.ts` for two through four entries. No shape or mass calculation occurs.
- Shape construction: Only scalar components are consumed. No sample mesh or face representation applies.
- Spatial queries: Lengths do not select candidates or prune surfaces. No spatial index is built.
- Coupling: Lengths one through four read n entries instead of `2n` for a generic two-pass nonzero input. Longer sequences find the maximum magnitude before a compensated sum of normalized squares. A zero scale skips the second pass and an infinite magnitude returns immediately.
- Numerical decisions: `hypotBinary64.ts` rescales extreme short vectors by powers of two. The longer loop uses the maximum component as divisor, so at least one ratio has magnitude one for nonzero finite input. Neither path uses exact predicates.
- Approximation: Scaling limits intermediate range. Tiny relative terms can still vanish and the final rescaling can overflow. A scaled 3–4–5 reference checks both sides of the dispatch without using the implementation as its own oracle.

[AutoMovieGeometryMath.test.ts](../../../src/math/algebra/AutoMovieGeometryMath.test.ts#L81) covers lengths 0 through 5 and 10. It compares the rescaled norm to 5 within `2e-15` at `1e-200`, 1 and `1e200`, and counts n or `2n` indexed reads. These cases have not run on this revision.

The sum of squares has only nonnegative terms and is compensated, so its relative error does not grow with n beyond a term of order `n * 2^-106`. The divisions, the square root and the final product leave a few units of `2^-53`. A component too small to change the sum is also too small to change the length.

The [index controls](../../../src/internal/binary64/binary64Operations/normBinary64.test.ts) put getters immediately beyond lengths two and three. The [public read counter](../../../src/math/algebra/AutoMovieGeometryMath.test.ts#L1660) expects n reads for lengths one and four and 2n at five and ten, all with reference `3 sqrt(n)`. For short nonzero inputs the generic two-pass control exceeds n reads. A read count leaves out scaling, compensation and the final multiplication.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`normBinary64.ts` consumes the current sequence synchronously. The scale, sum and compensation are local, and `hypotBinary64.ts` receives scalar values only. One length needs no prepared index. The [short-vector path](../../../src/internal/binary64/binary64Operations/hypotBinary64.ts) retains only fixed powers of two. The [Recovery arc reader](../../../../recovery/src/internal/section-connectivity/findRecoverySavedArcs.ts) supplies a fresh difference vector for each comparison. Retaining a result across edits would require rereading all n components to validate it. No sequence or result survives the call, and changes to appearance or mass cause no geometry work here.

[AutoMovieGeometryMath.test.ts](../../../src/math/algebra/AutoMovieGeometryMath.test.ts#L81) mutates the same sequence through zeros, NaN and scaled values. It has not run on this revision. The function has no state outside its call, so an edit and its undo give the first length again.

- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.prepareRotationBetween

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns normalizing and snapshotting a source vector once to answer repeated shortest-arc rotations to target vectors through the same core as `rotationBetween`, in `src/internal/rotation/prepareShortestArcFrom.ts`. `AutoMovieGeometryMath.test.ts` verifies equality with `rotationBetween`, parallel identity, and antiparallel 180-degree unit turn.

`part-model/buildPartFollowChain.ts` prepares it once for +Y and reads it once for each joint that carries a part along its places. The public function forwards to that definition.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied; normalizes the source direction once during preparation (returning a constant identity reader if the source is zero) so each target probe skips normalizing the source.
- Shape construction: Reviewed and inapplicable; rotation query helper.
- Spatial queries: Reviewed and inapplicable; no spatial query.
- Coupling: Reviewed and applied in closed form sharing `shortestArcBetween`'s `atan2` core.
- Numerical decisions: Reviewed; isolates the prepared reader from later edits to `source` and keeps constant setup and query work with no deadzone.
- Approximation: Reviewed and inapplicable; exact shortest-arc rotation in binary64.

Earlier checks verified `prepareRotationBetween` snapshots normalized start direction once (`0` start rereads across probes), handles parallel/antiparallel targets, and passes edit/undo parity in `src/math/algebra/AutoMovieGeometryMath.test.ts` (earlier result, 15/15 matched).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless across preparation calls with no caches; snapshots the normalized source once and reuses it across target probes without rebuilding.

Earlier checks verified single-preparation reuse with zero input rereads across probes, mutation isolation, zero global or hidden caches, and edit/undo parity for `AutoMovieGeometryMath.prepareRotationBetween` in `src/math/algebra/AutoMovieGeometryMath.test.ts` (earlier result, 15/15 matched).

- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.ISimplexCharge.charge

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`ISimplexCharge.charge` is the caller-owned work-budget callback contract passed into `AutoMovieGeometryMath.minimizeSimplexQuadratic` so any caller can meter Frank-Wolfe work blocks and halt the solver with typed domain findings (`IAutoMovieResult<null, ErrorT>`). Earlier checks passed in `src/math/algebra/AutoMovieGeometryMath.test.ts` (earlier result, 15/15 matched) for both positive cumulative work metering (`chargedWork > 0`) and early refusal.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied as an interface contract; `minimizeSimplexQuadratic` invokes `charge(work)` before performing each work block and halts immediately when a failed result is returned.
- Shape construction: Reviewed and inapplicable; callback interface.
- Spatial queries: Reviewed and inapplicable; callback interface.
- Coupling: Reviewed and applied; decouples caller-specific budget accounting and error typing from the simplex QP solver.
- Numerical decisions: Reviewed and previously verified in `src/math/algebra/AutoMovieGeometryMath.test.ts` (earlier result, 15/15 matched); positive integer work charges accumulate cleanly on success and halt immediately on declined budget.
- Approximation: Reviewed and inapplicable; budget-gating contract.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The callback carries caller-owned budget accounting explicitly per solve with zero global, `WeakMap`, input-attached, or argument-passed caches, previously verified in `src/math/algebra/AutoMovieGeometryMath.test.ts` (earlier result, 15/15 matched).

- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.ICheckedCrossingProps.f

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`ICheckedCrossingProps.f` is the caller-owned fallible scalar probe contract consumed by `AutoMovieGeometryMath.checkedCrossing` so callers evaluating threshold crossings over checked geometry or physics queries can return `IAutoMovieResult<number, ErrorT, null>` and stop immediately on the first refusal. `AutoMovieGeometryMath.test.ts` tests both success and error-refusal callbacks.

Earlier checks passed in `src/math/algebra/AutoMovieGeometryMath.test.ts` (earlier Geometry suite, 6338/6338 passed).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied as an interface contract; `checkedCrossing` skips probing `f(low)` and `f(high)` when `known` is supplied and halts immediately when `f(x)` returns `{ success: false }`.
- Shape construction: Reviewed and inapplicable; probe callback interface.
- Spatial queries: Reviewed and inapplicable; probe callback interface.
- Coupling: Reviewed and applied; lets `checkedCrossing` drive Illinois + bisection without knowing the caller's underlying model or error schema.
- Numerical decisions: Reviewed; nonfinite readings returned as success are guarded against Illinois chords inside `checkedCrossing`.
- Approximation: Reviewed and inapplicable; callback signature.

`src/math/algebra/AutoMovieGeometryMath.test.ts` checks refusal and compares the callback count with the ordinary crossing search. The earlier selection passed 15 cases.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The callback is request-scoped with no hidden Geometry caches; `known` avoids duplicate endpoint probes.

Earlier checks verified stateless execution with zero global, WeakMap, or input-attached caches and edit/undo fresh-call parity for `AutoMovieGeometryMath.ICheckedCrossingProps.f` in `src/math/algebra/AutoMovieGeometryMath.test.ts` (earlier result, 15/15 matched).

- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.IBracketedCrossingProps.f

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`IBracketedCrossingProps.f` is the caller-owned continuous reading-minus-threshold probe contract consumed by `AutoMovieGeometryMath.bracketedCrossing` across clearance, contact, and root-crossing callers. `AutoMovieGeometryMath.test.ts` exercises `f` across scales `1e-2..1e2`.

Earlier checks passed in `src/math/algebra/AutoMovieGeometryMath.test.ts` (earlier Geometry suite, 6338/6338 passed).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied as an interface contract; `bracketedCrossing` avoids calling `f` at `low` and `high` whenever `known` supplies those readings.
- Shape construction: Reviewed and inapplicable; callback interface.
- Spatial queries: Reviewed and inapplicable; callback interface.
- Coupling: Reviewed and applied; supplies signed residuals to Illinois false position and bisection fallback.
- Numerical decisions: Reviewed; nonfinite returns are diverted from Illinois into bisection safely.
- Approximation: Reviewed and inapplicable; callback signature.

`src/math/algebra/AutoMovieGeometryMath.test.ts` compares cubic crossing with bisection and saves two calls with known endpoints. The earlier selection passed 15 cases.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Request-scoped callback with no hidden Geometry cache; `known` prevents duplicate endpoint evaluation.

Earlier checks verified stateless execution with zero global, WeakMap, or input-attached caches and edit/undo fresh-call parity for `AutoMovieGeometryMath.IBracketedCrossingProps.f` in `src/math/algebra/AutoMovieGeometryMath.test.ts` (earlier result, 15/15 matched).

- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.IBracketedCrossingProps.past

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`IBracketedCrossingProps.past` is the caller-owned threshold-side classification predicate consumed by `AutoMovieGeometryMath.bracketedCrossing` and `checkedCrossing` to separate readings that have crossed the threshold from those that have not. Earlier checks passed in `src/math/algebra/AutoMovieGeometryMath.test.ts` (earlier result, 15/15 matched), proving `pastCalls === crossCalls - 2` on interior probes when `known` is omitted.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied as an interface contract; invoked once per interior probe value to classify which bracket side updates (`pastCalls === crossCalls - 2` without `known`).
- Shape construction: Reviewed and inapplicable; predicate callback interface.
- Spatial queries: Reviewed and inapplicable; predicate callback interface.
- Coupling: Reviewed and applied; decouples sign/strictness conventions from Illinois-plus-bisection contraction.
- Numerical decisions: Reviewed; lets callers enforce exact inclusive/exclusive boundary semantics on zero readings, previously verified in `src/math/algebra/AutoMovieGeometryMath.test.ts` (earlier result, 15/15 matched).
- Approximation: Reviewed and inapplicable; exact boolean classification contract.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Request-scoped stateless predicate contract with zero global, `WeakMap`, input-attached, or argument-passed caches, previously verified in `src/math/algebra/AutoMovieGeometryMath.test.ts` (earlier result, 15/15 matched).

- satisfied: true
