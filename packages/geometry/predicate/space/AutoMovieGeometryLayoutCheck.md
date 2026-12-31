# src/space/AutoMovieGeometryLayoutCheck.ts#AutoMovieGeometryLayoutCheck.check

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

A caller gives [AutoMovieGeometryLayoutCheck.check](../../src/space/AutoMovieGeometryLayoutCheck.ts) the occupied boxes of a set and the overlaps it means, and asks when any other two block each other. [checkLayout](../../src/internal/timed-occupancy/checkLayout.ts) answers from ids, intervals, boxes and `frozen`. A role enters only the words of a finding, so no kind of furniture, actor or camera has a rule of its own.

This is a static query over stated boxes. Whether a box covers a motion belongs to the package that states it, and what the picture shows belongs to Render. Static layouts are checked in Geometry. Only the pairs that meet are compared with the allowances, so the request pays for no other pair.

`src/space/AutoMovieGeometryLayoutCheck.test.ts#a chair beside the unused end of a door's swing and a path walked at different times pass` and `src/space/AutoMovieGeometryLayoutCheck.test.ts#counts two frozen volumes that meet without reporting them, and splits a block around an allowance` give unrelated layouts to the same rules. Neither has been run on this revision, and independent review is outstanding.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. Only overlapping pairs reach the allowances. Two frozen items are counted and subtract no interval. Reasons are written only for blocks, and no key of a pair is built when no allowance is valid.
- Shape construction: Reviewed, not applicable. The caller supplies the boxes, and the operation builds no shape or mass.
- Spatial queries: Reviewed and applied. [joinTimedOccupancy](../../src/internal/timed-occupancy/joinTimedOccupancy.ts) finds the overlapping pairs with its sweeps along time and space. An allowance is found by a key of both ids in one order, led by the length of the first, so no two pairs share a key.
- Coupling: Reviewed and applied. Pairs are independent. The allowances of one pair are sorted once, and one cursor subtracts them in a single pass.
- Numerical decisions: Reviewed, no exact predicate is needed. All decisions compare input numbers without arithmetic. An interval that is left only at the bound of an allowance is no block, and an overlap of one instant is a block unless an allowance holds that instant.
- Approximation: Reviewed, not applicable. The difference of the intervals is exact for the stated numbers.

Beyond the join, `P` overlapping pairs and `A` valid allowances cost `P` lookups, `O(A log A)` comparisons to sort and at most `A` steps of the cursor, because each allowance belongs to one pair. Comparing every pair with every allowance would cost `P * A`. Blocks go straight to the result without a list for each pair.

`src/space/AutoMovieGeometryLayoutCheck.test.ts#reports a lamp on a route while it is walked, and an allowed seat only outside its allowance` and `src/space/AutoMovieGeometryLayoutCheck.test.ts#counts two frozen volumes that meet without reporting them, and splits a block around an allowance` compare blocks and their order with intervals worked out by hand. `src/internal/timed-occupancy/checkLayout.test.ts#allowances distinguish separators inside either id and merge reversed spans` detects a key that joins two pairs. `src/internal/timed-occupancy/joinTimedOccupancy.test.ts#simultaneous strips prune spatial comparisons on each axis and keep time counts` limits the coordinate reads of this operation too and shows that all pairs exceed the limit. None has been run on this revision, and independent review is outstanding.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

One request joins its items once, builds one map of items and one of allowances, and sorts the allowances of a pair at most once, when that pair overlaps. A prepared query was rejected, because one call answers for all pairs together.

The result depends on the request alone. The operation sorts only arrays that it made, changes no input and keeps nothing after it returns, so an edit or its undo is a new call that equals a fresh calculation. It builds no geometry that an appearance or a mass could invalidate, and holds no mesh hierarchy to refit.

`src/space/AutoMovieGeometryLayoutCheck.test.ts#prunes non-coexisting pairs across N and 2N items, is permutation-invariant, and preserves edit/undo parity` detects a result that remembers an earlier call. It has not been run on this revision, and independent review is outstanding.

- satisfied: true
