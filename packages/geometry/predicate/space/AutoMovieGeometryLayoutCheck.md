# src/space/AutoMovieGeometryLayoutCheck.ts#AutoMovieGeometryLayoutCheck.check

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[AutoMovieGeometryLayoutCheck.check](../../src/space/AutoMovieGeometryLayoutCheck.ts) reports blocking time spans for a layout through [checkLayout](../../src/internal/timed-occupancy/checkLayout.ts). Frozen scenery and movable placements share one closed-box join and different reporting rules.

The [public control](../../src/space/AutoMovieGeometryLayoutCheck.test.ts#L62) is `src/space/AutoMovieGeometryLayoutCheck.test.ts#counts two frozen volumes that meet without reporting them, and splits a block around an allowance`. Geometry has no observed result for the changed revision and its consumers.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only intersecting pairs can produce blocks. Two frozen items increment a count without any interval subtraction.
- Shape construction: The caller supplies boxes and times. No mesh, mass or continuous collision solve is requested.
- Spatial queries: [joinTimedOccupancy](../../src/internal/timed-occupancy/joinTimedOccupancy.ts) supplies ordered intersecting pairs. An unordered length-prefixed key isolates each pair’s allowances.
- Coupling: Each pair’s sorted closed allowances advance one cursor. An uncovered instant survives only for an instantaneous overlap.
- Numerical decisions: Closed endpoint comparisons need no tolerance. Unknown identifiers, self allowances and reversed spans retain their input paths.
- Approximation: The result is exact for the stated intervals and boxes. Their fit to a moving object is outside this operation.

For P hits and k relevant allowances per pair, subtraction scans at most k after sorting. Uncovered spans go directly into the output with zero intermediate span lists, including P unallowed pairs. The independent interval-difference, counts and finding order comparison remains pending.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The item map and allowance groups are built once per request. Only used groups are sorted, at most once per distinct pair. Edited roles, bounds, times or allowances require a fresh request. No caller retention or undo counts have been observed.

- satisfied: false
