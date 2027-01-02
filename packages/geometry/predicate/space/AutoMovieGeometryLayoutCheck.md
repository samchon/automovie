# src/space/AutoMovieGeometryLayoutCheck.ts#AutoMovieGeometryLayoutCheck.check

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`check` delegates to `src/internal/timed-occupancy/checkLayout.ts#checkLayout`, joining volume occupancy in time first and reporting pairs that overlap in space and time beyond allowed overlaps, ignoring frozen pairs. It covers every admitted request regardless of item or allowance order, reports invalid items as findings and continues with the rest, and computes no mass or inertia.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only pass/fail, blocks, tested and skipped pair counts and frozen/allowed overlap counts are produced.
- Shape construction: No shape is built; items supply closed time intervals and world boxes, joined using temporal clipping.
- Spatial queries: Pair boxes are tested for overlap only after temporal overlap is established, and allowed overlaps are removed by the joined intervals.
- Coupling: Time joining and spatial box tests are coupled so items at different times are never treated as blocks; ordering passes are deterministic for any input order.
- Numerical decisions: Closed intervals and boxes use exact inclusive inequalities in binary64; touching counts as overlap.
- Approximation: Box tests are conservative enclosures supplied by the request; the checker does not approximate shapes beyond them.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The check performs one sort-and-sweep pass over the supplied items with transient per-call structures and no hidden cache; repeated equal input yields the same result.

- satisfied: true
