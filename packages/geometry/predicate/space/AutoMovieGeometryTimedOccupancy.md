# src/space/AutoMovieGeometryTimedOccupancy.ts#AutoMovieGeometryTimedOccupancy.join

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`join` delegates to `src/internal/timed-occupancy/joinTimedOccupancy.ts#joinTimedOccupancy`, returning every pair of items whose closed time intervals and closed world boxes both meet together with their shared interval, via a time sort-and-sweep with spatial-axis pruning. It covers every admitted item list regardless of order, reports invalid items and continues, and computes no mass or inertia.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only ordered pair records and tested/skipped counts are produced.
- Shape construction: No shape is constructed; items supply closed time intervals and world boxes.
- Spatial queries: Sweep along time skips non-coexisting pairs without reading boxes; a spatial-axis sweep within coexisting items prunes boxes that lie apart.
- Coupling: Temporal clipping and spatial box pruning are coupled so pair intervals and pair membership are consistent and independent of item order.
- Numerical decisions: Closed interval and box comparisons are exact binary64 inclusive tests; touching pairs count as intersections.
- Approximation: Boxes are conservative bounds supplied by the request; the sweep does not refine shapes beyond them.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The join performs one transient sweep per call with no retained state; pairs and counts are invariant under input order.

- satisfied: true
