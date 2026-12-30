# src/geometry/curve/IAutoMoviePlanContourWalks64Plans.ts#IAutoMoviePlanContourWalks64Plans.prepare

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Preparation joins selected rings in the supplied order and notifies the owner about inserted slit points. Single rings need no slit.

Source and cases include [IAutoMoviePlanContourWalks64Plans.prepare](../../../src/geometry/curve/IAutoMoviePlanContourWalks64Plans.ts), [planContourWalks64](../../../src/geometry/curve/AutoMovieGeometryCurve.ts), [planContourWalks64](../../../src/internal/curve/engineCurve/planContourWalks64.ts) and [IAutoMoviePlanContourWalks64Plans.test.ts, line 48](../../../src/geometry/curve/IAutoMoviePlanContourWalks64Plans.test.ts#L48).

The earlier record reports 12 cases passing. Geometry still needs independent review and results from the relevant suites and affected consumers on this revision.

`src/geometry/curve/IAutoMoviePlanContourWalks64Plans.test.ts#prepare skips singletons and duplicate selections, avoids premature resolve lock, and resolves singletons directly`

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: A new k-ring selection performs k−1 joins. A repeated ordered key and a singleton require none. Compare with recomputing all joins before every emission. Count the requested construction separately from mesh emission and mass aggregation, neither of which this step requests.
- Shape construction: AutoMovieGeometryContourSlit64.join builds the slit banks only on a previously unseen multiple selection.
- Spatial queries: Compare the slit’s selected edge with exhaustive point-to-segment distances. Check outward bounds and tie order at equidistant banks.
- Coupling: Inserting a slit can refine an earlier ring. Resolution must wait until every preparation has finished.
- Numerical decisions: Check both orders of two named rings, an empty selection and repeated requests. Inspect insertion arguments and the first refusal after resolution has begun.
- Approximation: Use the declared sampled rings and verify that insertion lies on the selected segment. No new surface fit is requested.

The work comparison for `prepare` remains unverified on identical inputs at the stated accuracy. Geometry must record the counts, output differences and any ordered findings together.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The ordered ID trie belongs to this planner. All joins precede resolution so later refinement is visible. Compare changed ring geometry using a new planner and repeat after undo. Current evidence does not establish the full reuse and invalidation comparison for `prepare`.

- satisfied: false

# src/geometry/curve/IAutoMoviePlanContourWalks64Plans.ts#IAutoMoviePlanContourWalks64Plans.resolve

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Resolution returns a singleton’s original points or expands a previously prepared multi-ring walk across the final sheet identities.

Source and cases include [IAutoMoviePlanContourWalks64Plans.resolve](../../../src/geometry/curve/IAutoMoviePlanContourWalks64Plans.ts), [planContourWalks64](../../../src/geometry/curve/AutoMovieGeometryCurve.ts), [planContourWalks64](../../../src/internal/curve/engineCurve/planContourWalks64.ts) and [IAutoMoviePlanContourWalks64Plans.test.ts, line 110](../../../src/geometry/curve/IAutoMoviePlanContourWalks64Plans.test.ts#L110).

The earlier record reports 12 cases passing. Geometry still needs independent review and results from the relevant suites and affected consumers on this revision.

`src/geometry/curve/IAutoMoviePlanContourWalks64Plans.test.ts#resolve expands refined rings using cached per-ring identity maps and matches fresh parity across edit/undo`

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: At most one identity index per participating ring is needed across repeated resolutions. Compare with rescanning the ring for every consecutive pair. A singleton requires no index. Count the requested construction separately from mesh emission and mass aggregation, neither of which this step requests.
- Shape construction: The expanded walk inserts refined same-ring points between the original corners.
- Spatial queries: The sheet ID table selects exact positions on one ring without a distance search.
- Coupling: Only matching owners can supply intervening points. Different owners preserve the slit transition.
- Numerical decisions: Compare the expanded walk with manual traversal through each insertion. Check absent preparations, missing sheet identities and ordered transitions between owners.
- Approximation: Compare the final incidence sequence with a direct cyclic walk. No smoothing may move either bank.

The work comparison for `resolve` remains unverified on identical inputs at the stated accuracy. Geometry must record the counts, output differences and any ordered findings together.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The first successful resolution fixes the preparation phase. Per-ring lookups remain valid for that finalized geometry only. Recreate the planner after an edit and compare the restored point order and identity. Current evidence does not establish the full reuse and invalidation comparison for `resolve`.

- satisfied: false
