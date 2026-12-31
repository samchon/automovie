# src/space/AutoMovieGeometryTimedOccupancy.ts#AutoMovieGeometryTimedOccupancy.join

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

A caller gives [AutoMovieGeometryTimedOccupancy.join](../../src/space/AutoMovieGeometryTimedOccupancy.ts) items with an id, a closed interval and a closed world box, and asks which pairs meet in both. [joinTimedOccupancy](../../src/internal/timed-occupancy/joinTimedOccupancy.ts) reads nothing else of an item, so a route, a door and a camera envelope take the same path. This is a static query over stated boxes. It compiles no motion and measures no clearance, which stay with Kinematics and Physics.

[checkLayout](../../src/internal/timed-occupancy/checkLayout.ts) passes its items through unchanged and adds the overlaps that a layout allows. A caller that only asks who meets whom needs none of that and takes the pairs from here. The budget that chooses between the two sweeps comes from the number of items in a group, never from a caller, role or size of a box.

`src/space/AutoMovieGeometryTimedOccupancy.test.ts#pairs a shared path only while both use it, and skips users at disjoint times` and `src/internal/timed-occupancy/joinTimedOccupancy.test.ts#simultaneous strips prune spatial comparisons on each axis and keep time counts` give unrelated layouts to the same operation. Neither has been run on this revision, and independent review is outstanding.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. A pair gets its shared interval only after `intersects` accepts it, so a pair that does not meet builds no record. `tested` is the number of pairs whose closed intervals meet and `skipped` the number of the others, as [ICounts](../../../interface/src/production/scene/IAutoMovieTimedOccupancy.ts) states. Dense groups obtain `tested` from their sorted starts without visiting a pair.
- Shape construction: Reviewed, not applicable. The caller supplies the boxes, and the operation builds no shape, face or mass.
- Spatial queries: Reviewed and applied. Groups of items that are connected in time are swept apart. A dense group is swept along the axis of [sweepOccupiedBoxes](../../src/internal/timed-occupancy/sweepOccupiedBoxes.ts) with the widest gap, but only when that visits fewer pairs than share a time. Both sweeps stop at the first start strictly beyond an end, so touching items stay in, and `intersects` decides each visited pair. No bound needs outward rounding, because the stated numbers are compared as they are. A hierarchy was rejected, because all pairs are asked for once.
- Coupling: Reviewed and applied. Time and the three axes are independent closed conditions, so one axis alone can exclude a pair. Pairs are sorted by id after either sweep, so the sweep that ran does not show in the result.
- Numerical decisions: Reviewed, no exact predicate is needed. Every decision compares two input numbers without arithmetic. Repeated ids, reversed intervals and inverted boxes are told with their path before the sweep.
- Approximation: Reviewed, not applicable. Nothing is interpolated or fitted. How well a box fits a moving thing belongs to the caller that states it.

For `n` items, `P` results and `T` pairs that share a time, the join costs `O(n log n + P log P)` comparisons and at most `T` visits. A group of `m` items with at most `m(ceil(log2 m) + 1)` such pairs is swept in time directly. A larger one adds `O(m log m)` for the count and the spatial order. `n` simultaneous strips along one axis visit no pair, while testing all of them visits `n(n - 1) / 2`. When all boxes meet at once every pair is a result, so no method visits fewer.

`src/space/AutoMovieGeometryTimedOccupancy.test.ts#equals every pair tested one by one over seeded random rooms` compares pairs and their order with a separate test of all pairs. `src/internal/timed-occupancy/joinTimedOccupancy.test.ts#simultaneous strips prune spatial comparisons on each axis and keep time counts` limits the coordinate reads and shows that all pairs exceed the limit. `src/internal/timed-occupancy/joinTimedOccupancy.test.ts#dense mixed intervals count time contacts and retain only touching boxes` detects a lost contact in a dense group. None has been run on this revision, and independent review is outstanding.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

One call sorts its items once and orders each dense group at most once along one axis. The order serves all pairs of the call. A prepared query was rejected, because the operation answers for all pairs together and leaves no later probe to serve. `checkLayout` joins once per request and reads pairs and counts from that result.

The result depends on `items` alone. The operation sorts its own array, keeps nothing after it returns and has no cache, so an edit or its undo is a new call that equals a fresh calculation. It builds no geometry that an appearance or a mass could invalidate, and holds no mesh hierarchy to refit.

`src/space/AutoMovieGeometryTimedOccupancy.test.ts#prunes coexisting disjoint boxes spatially across N and 2N items and preserves edit/undo parity` detects a result that remembers an earlier call. It has not been run on this revision, and independent review is outstanding.

- satisfied: true
