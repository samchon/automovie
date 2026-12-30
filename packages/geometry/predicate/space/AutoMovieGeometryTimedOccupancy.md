# src/space/AutoMovieGeometryTimedOccupancy.ts#AutoMovieGeometryTimedOccupancy.join

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[AutoMovieGeometryTimedOccupancy.join](../../src/space/AutoMovieGeometryTimedOccupancy.ts) finds all simultaneous intersections of closed boxes via [joinTimedOccupancy](../../src/internal/timed-occupancy/joinTimedOccupancy.ts). The same query handles timed moving items and frozen scenery in [checkLayout](../../src/internal/timed-occupancy/checkLayout.ts).

The [public control](../../src/space/AutoMovieGeometryTimedOccupancy.test.ts#L96) is `src/space/AutoMovieGeometryTimedOccupancy.test.ts#equals every pair tested one by one over seeded random rooms`. Geometry has no observed result for the changed revision and its consumers.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only valid unique items enter the sweep. Counts describe temporal candidates and skipped pairs, independently of actual box visits.
- Shape construction: Minima and maxima are supplied. No faces, mass or swept hulls are built.
- Spatial queries: Connected time groups exclude disjoint windows. [sweepOccupiedBoxes](../../src/internal/timed-occupancy/sweepOccupiedBoxes.ts) can prune dense groups by an axis gap. Equality survives every cut. The spatial sweep counts candidate ranges before visiting them and returns to time order if that would inspect fewer or equal pairs.
- Coupling: Time and three box axes must all overlap. Group separation is independent of spatial bounds. Pair identifiers determine final order.
- Numerical decisions: Exact comparisons on represented endpoints preserve touching witnesses. Duplicate IDs, reversed times and inverted axes are reported before exclusion.
- Approximation: There is no interpolation or clearance estimate. Results concern the supplied boxes only.

For n items with group size m, the maximum m(m−1)/2 candidates selects a single time pass when within m(ceil(log₂ m)+1). This removes the preliminary binary counts for those groups. Larger groups visit no more pairs than their temporal overlaps. They still have a quadratic worst case when all intervals and boxes intersect. The all-pairs case and real primitive counts remain unobserved.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Sorting and grouping occur once in the join. There is no hierarchy to refit. Input edits need a new join and the layout consumer reuses its result. Fresh comparison after edits and undo is pending.

- satisfied: false
