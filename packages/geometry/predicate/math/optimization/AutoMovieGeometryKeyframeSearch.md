# src/math/optimization/AutoMovieGeometryKeyframeSearch.ts#AutoMovieGeometryKeyframeSearch.prepareFirstContaining

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`prepareFirstContaining` forwards priority-ordered intervals to `src/internal/keyframes/keyframeSearch.ts` (`prepareFirstContaining`), returning a reader of the earliest-listed interval containing a time. It owns reusable interval stabbing in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: The caller requests a stabbing reader; preparation runs once in `O(n log n)` and each read is `O(log n)`.
- Shape construction: Inapplicable; interval-index construction, no geometric shape.
- Spatial queries: Sorted disjoint/touching intervals use one end search; overlapping/nested intervals use a segment tree over ends/gaps for `O(log n)` stabbing, returning the earliest-listed interval.
- Coupling: Interval priority order couples with stabbing results; intervals with `end <= start` hold nothing.
- Numerical decisions: Binary64 comparisons over supplied interval bounds; half-open `[start,end)` semantics preserved.
- Approximation: Exact stabbing for the supplied intervals; no approximation.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
The reader retains its prepared sorted/segment-tree index across reads without rebuilding; state is explicit in the returned closure, no global cache.
- satisfied: true

# src/math/optimization/AutoMovieGeometryKeyframeSearch.ts#AutoMovieGeometryKeyframeSearch.prepareSegment

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`prepareSegment` forwards length, `timeAt` callback and exact-key tie rule to `src/internal/keyframes/keyframeSearch.ts` (`prepareSegment`), returning a reader for the lower index of the segment around a time on a strictly increasing clock. It owns reusable keyframe segment lookup in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: One segment reader is requested; reads use binary search over the ordered clock and optional hint only affects locality.
- Shape construction: Inapplicable; clock-index structure, no geometric shape.
- Spatial queries: Sorted keys/search bounds prune reads logarithmically; out-of-range times select nearest end segment.
- Coupling: Exact interior key selects preceding/following segment per `exactKey`; hint never changes the answer as documented.
- Numerical decisions: Binary64 time/key comparisons over the supplied finite strictly increasing clock.
- Approximation: Exact segment choice for supplied clock; no approximation.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
The reader reuses the fixed clock (`timeAt`) and requires keys fixed for its lifetime; no global cache, state in closure only.
- satisfied: true

# src/math/optimization/AutoMovieGeometryKeyframeSearch.ts#AutoMovieGeometryKeyframeSearch.prepareSegmentSweep

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`prepareSegmentSweep` forwards length, `timeAt` and tie rule to `src/internal/keyframes/keyframeSearch.ts` (`prepareSegmentSweep`), returning a segment reader that retains one interval across nearby reads while any seek is `O(log n)` at most. It owns reusable fixed-clock sweeping lookup in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: One segment reader is requested; each call checks the retained interval first, skipping key reads while inside it, else performs at most `O(log n)` seek.
- Shape construction: Inapplicable; clock index only.
- Spatial queries: Retained interval membership avoids key reads for nearby times; out-of-interval reads fall back to logarithmic search.
- Coupling: Retained interval, fixed clock, tie rule and requested time are coupled; answers match `prepareSegment`.
- Numerical decisions: Binary64 time/key comparisons in `keyframeSearch.ts`.
- Approximation: Exact segment result for supplied clock; retained interval only short-circuits equivalent reads.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Retains one interval in the reader across calls and reuses the fixed clock; no global cache is used.
- satisfied: true
