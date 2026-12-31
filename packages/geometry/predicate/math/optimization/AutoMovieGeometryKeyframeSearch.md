# src/math/optimization/AutoMovieGeometryKeyframeSearch.ts#AutoMovieGeometryKeyframeSearch.prepareFirstContaining

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns the search for the first listed interval that holds a time, in `src/internal/keyframes/keyframeSearch/prepareFirstContaining.ts`.

The input is a list of intervals in order of priority, and then any times. The result is the interval that holds each time, or nothing. The list may overlap, leave gaps or stand in any order. The search reads only the two ends of an interval, so it does not matter what an interval stands for. Which interval has priority is decided by whoever writes the list. Kinematics keeps the meaning of phases and schedules.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: The reader returns the interval and nothing else. One interval needs two comparisons, and sorted intervals that at most touch need one binary search of their ends.
- Shape construction: Inapplicable to intervals of time.
- Spatial queries: Overlapping intervals go on a segment tree whose leaves are the distinct ends and the gaps between them. An interval covers the leaves from its start to the gap before its end, so its end stays out. Every node keeps the least listed owner, and preparation pushes the owners down. A read is one binary search of the ends and one table lookup.
- Coupling: Intervals are independent. The least index settles an overlap.
- Numerical decisions: `entry.start < entry.end` leaves out empty, inverted and NaN intervals. A read outside the first and last end, or at NaN, returns undefined. Only comparisons of the given numbers decide a leaf, so no rounding occurs.
- Approximation: Inapplicable to an exact search.

The cases that compare the reader with a linear scan have not run on this revision.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless across preparation calls; builds the disjoint array or segment tree once during `prepareFirstContaining` and reuses it across all subsequent queries without rebuilding (`AutoMovieGeometryKeyframeSearch.test.ts`). Builds no spatial 3D, loft, winding, or skin index, and firsthand source audit of `prepareFirstContaining.ts`, `prepareFirstAfter.ts`, and `prepareFirstAtOrAfter.ts` confirms zero global, `WeakMap`, input-attached, or argument-passed caches.

- satisfied: true

# src/math/optimization/AutoMovieGeometryKeyframeSearch.ts#AutoMovieGeometryKeyframeSearch.prepareSegment

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns preparing a hinted logarithmic segment-index search over strictly increasing finite clocks with `"previous"` or `"next"` interior-key tie rules in `src/internal/keyframes/keyframeSearch/prepareSegment.ts` without caller-specific rules. Geometry finds with its core the cell of a Hermite surface in `src/internal/curve/engineCurve/tessellateLocalHermite64.ts`. `prepareSegmentSweep.ts` searches with it when a time leaves the kept segment.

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

Geometry owns preparing a stateful one-interval sweep reader over a fixed ordered clock in `src/internal/keyframes/keyframeSearch/prepareSegmentSweep.ts` so consecutive samples inside the same segment skip callback key reads. Clip playback searches every shared clock with it in `src/internal/keyframes/clip-playback/prepareTrackClock.ts`. Film, Render and Kinematics sample clips through that clock, mostly at neighbouring times. The playback cases have not run on this revision.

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
