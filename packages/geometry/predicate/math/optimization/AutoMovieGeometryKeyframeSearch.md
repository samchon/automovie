# src/math/optimization/AutoMovieGeometryKeyframeSearch.ts#AutoMovieGeometryKeyframeSearch.prepareFirstContaining

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns preparing an `O(log n)` priority-ordered interval stabbing reader (`[start, end)`) in `src/internal/keyframes/keyframeSearch/prepareFirstContaining.ts` without caller-specific rules. Earlier checks passed on empty, single, touching, overlapping, inverted, and `NaN` intervals in `src/math/optimization/AutoMovieGeometryKeyframeSearch.test.ts`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied in `prepareFirstContaining.ts`; returns a direct `O(1)` closure for `< 2` admitted intervals, uses a single binary search `prepareFirstAfter` for sorted disjoint intervals, and pushes segment-tree minimum owners down to leaves so every overlapping query performs one `O(log n)` binary search plus an `O(1)` table lookup.
- Shape construction: Reviewed and inapplicable; 1D interval stabbing structure.
- Spatial queries: Reviewed and applied; previously verified in `AutoMovieGeometryKeyframeSearch.test.ts` (earlier result `45/45`) with logarithmic probe-count bounds on sorted and priority-overlapping intervals at `n = 128, 256` beating linear scan.
- Coupling: Reviewed and applied via shared `prepareFirstAfter` and `prepareFirstAtOrAfter` binary searches.
- Numerical decisions: Reviewed and applied; filters inverted/NaN intervals via `entry.start < entry.end` and guards queries via `!(t >= times[0] && t <= times[times.length - 1])` so `NaN` returns `undefined`, previously verified in `AutoMovieGeometryKeyframeSearch.test.ts` (earlier result `45/45`).
- Approximation: Reviewed and inapplicable; exact half-open `[start, end)` containment and list-priority tie order.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless across preparation calls; builds the disjoint array or segment tree once during `prepareFirstContaining` and reuses it across all subsequent queries without rebuilding (`AutoMovieGeometryKeyframeSearch.test.ts`). Builds no spatial 3D, loft, winding, or skin index, and firsthand source audit of `prepareFirstContaining.ts`, `prepareFirstAfter.ts`, and `prepareFirstAtOrAfter.ts` confirms zero global, `WeakMap`, input-attached, or argument-passed caches.

- satisfied: true

# src/math/optimization/AutoMovieGeometryKeyframeSearch.ts#AutoMovieGeometryKeyframeSearch.prepareSegment

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns preparing a hinted logarithmic segment-index search over strictly increasing finite clocks with `"previous"` or `"next"` interior-key tie rules in `src/internal/keyframes/keyframeSearch/prepareSegment.ts` without caller-specific rules. Earlier checks passed on irregular clocks, 200-key linear-scan oracle, clamping, both tie rules, and forward/reverse/random seeks in `src/math/optimization/AutoMovieGeometryKeyframeSearch.test.ts`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied in `prepareSegment.ts`; probes up to two neighboring segments around caller-supplied `hint` in `O(1)` before bisecting the narrowed range in `O(log n)`, previously verified at `count = 1025` with `reads <= 10 + 5 * (count - 1)` in `AutoMovieGeometryKeyframeSearch.test.ts:74`.
- Shape construction: Reviewed and inapplicable; 1D ordered clock search.
- Spatial queries: Reviewed and applied; exact `O(1)` local-hint probe plus `O(log n)` bisection previously verified against a linear-scan oracle over 200 keys and sequential/random seeks (`AutoMovieGeometryKeyframeSearch.test.ts`).
- Coupling: Reviewed and applied via single `before(index, t)` predicate encapsulating `"previous"` and `"next"` tie rules.
- Numerical decisions: Reviewed and applied; validates integer `hint` bounds and avoids overflow in midpoint calculation `low + Math.ceil((high - low) / 2)`, previously verified across negative, fractional, and clamped queries in `AutoMovieGeometryKeyframeSearch.test.ts`.
- Approximation: Reviewed and inapplicable; exact segment index search.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless across preparation and query calls (caller owns any optional `hint`); prepares one lightweight closure reused across all reads (`AutoMovieGeometryKeyframeSearch.test.ts`). Builds no spatial, loft, winding, or skin index, and firsthand source audit of `prepareSegment.ts` confirms zero global, `WeakMap`, input-attached, or argument-passed caches.

- satisfied: true

# src/math/optimization/AutoMovieGeometryKeyframeSearch.ts#AutoMovieGeometryKeyframeSearch.prepareSegmentSweep

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns preparing a stateful one-interval sweep reader over a fixed ordered clock in `src/internal/keyframes/keyframeSearch/prepareSegmentSweep.ts` so consecutive playback samples inside the same segment skip callback key reads without caller-specific rules. Earlier checks verified exact parity with unhinted `prepareSegment` across forward, reverse, and random seeks for both `"previous"` and `"next"` tie rules in `src/math/optimization/AutoMovieGeometryKeyframeSearch.test.ts`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied in `prepareSegmentSweep.ts`; retains the active segment endpoints `[start, end]` and returns `hint` in `O(1)` with `0` additional `timeAt` reads while `t` stays inside the interval (`assert.equal(reads, before)` at `count = 1025` in `AutoMovieGeometryKeyframeSearch.test.ts:71`), falling back to hinted `prepareSegment` (`<= 10 + 5 * (count - 1)` total reads across 1024 segments).
- Shape construction: Reviewed and inapplicable; 1D clock sweep search.
- Spatial queries: Reviewed and applied; exact interval cache hit (`0` reads) and `O(log n)` miss previously verified against `prepareSegment` across all seek orders (`AutoMovieGeometryKeyframeSearch.test.ts`).
- Coupling: Reviewed and applied by delegating misses to `prepareSegment` and publishing `start`, `end`, and `hint` atomically after the last `timeAt` call so callback throws never leave torn state.
- Numerical decisions: Reviewed and applied; extends outer clamping bounds to `-Infinity` and `Infinity` cleanly with strict `"next"` vs `"previous"` boundary inequalities, previously verified in `AutoMovieGeometryKeyframeSearch.test.ts`.
- Approximation: Reviewed and inapplicable; exact segment index search.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless across preparation calls; retains only the explicitly contracted per-reader single-interval sweep state inside the returned reader closure and delegates misses to `prepareSegment` without duplicating search logic (`AutoMovieGeometryKeyframeSearch.test.ts`). Builds no spatial, loft, winding, or skin index, and firsthand source audit of `prepareSegmentSweep.ts` confirms zero global, `WeakMap`, input-attached, or argument-passed caches.

- satisfied: true
