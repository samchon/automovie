# src/geometry/sweep/IAutoMovieSweepOrientation.ts#IAutoMovieSweepOrientation.update

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[IAutoMovieSweepOrientation.update](../../../src/geometry/sweep/IAutoMovieSweepOrientation.ts), through [orientSweep.ts](../../../src/internal/sweep-form/orientSweep.ts), converts selected absolute station rotations to offsets from a fixed or transported basis. The spine owner must finish its update first.

[IAutoMovieSweepOrientation.test.ts](../../../src/geometry/sweep/IAutoMovieSweepOrientation.test.ts) is the control for mixed given flags, fixed axes and moving frames. Count transport calls for the same flags in both modes. The previous working tree predates the fixed-basis change.

The current changes remain unverified. Independent controls and affected consumer suites remain unverified for this page.

Related assertions appear in `src/geometry/sweep/IAutoMovieSweepOrientation.test.ts#update skips ungiven rotations, preserves orthonormal clamped frames, and avoids heap allocations` and `src/geometry/sweep/IAutoMovieSweepOrientation.test.ts#update edit-and-undo produces bit-exact parity with a fresh compiler`.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: For g given rotations, moving axes read g frames. Fixed axes read one initial frame instead of g + 1. Neither mode meshes the sweep or aggregates mass.
- Shape construction: The output is a row of offsets per station. No section vertices are evaluated.
- Spatial queries: Station indices are supplied. A search for a nearest station would change the update rule.
- Coupling: One [conjugated basis](../../../src/internal/quaternion-rows/conjugateQuaternionRow.ts) serves all g fixed turns. Moving stations each require their own inverse. Ungiven rows are identity and ignore rotation data.
- Numerical decisions: Normalize selected rotations and products. Compare scaled and opposite-sign quaternion inputs as orientations, including twist.
- Approximation: The operation stores relative turns without fitting. Recompose at the knots against the supplied absolute orientations.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The handle owns its offsets and scratch. The first fixed inverse is prepared only when a station is given. Rewrite flags, rotations or the transport, then update before probing. Compare edit and undo with separately constructed handles.

- satisfied: false

# src/geometry/sweep/IAutoMovieSweepOrientation.ts#IAutoMovieSweepOrientation.frame

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[IAutoMovieSweepOrientation.frame](../../../src/geometry/sweep/IAutoMovieSweepOrientation.ts), through [orientSweep.ts](../../../src/internal/sweep-form/orientSweep.ts), writes the clamped spine origin and three section axes into twelve caller slots. Fixed orientation keeps the initial basis while position follows the spine.

[IAutoMovieSweepOrientation.test.ts](../../../src/geometry/sweep/IAutoMovieSweepOrientation.test.ts) is the control for clamping, packed offsets, quaternion sign and unchanged surrounding slots. The previous working tree predates the fixed-basis change.

Related assertions appear in `src/geometry/sweep/IAutoMovieSweepOrientation.test.ts#update skips ungiven rotations, preserves orthonormal clamped frames, and avoids heap allocations`.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: A probe reads one carried frame. With no turns it skips quaternion conversion, interval lookup and composition. It requests no shape or mass.
- Shape construction: Only the section frame is published. A mesh would add work unrelated to the requested station.
- Spatial queries: Outside the station interval use its first or last rotation. Interior lookup uses [searchSorted](../../../src/internal/sorted-search/searchSorted.ts) on increasing knots, with at most one adjacent pair to interpolate.
- Coupling: The relative turn acts in the carried basis. Origin is unchanged by that product. The borrowed transport promises only a frame callback. A fixed probe keeps its origin and uses the forward basis quaternion prepared alongside its inverse. One conversion per turned fixed update replaces one plus the number of probes. At an exact interior knot, copying its offset avoids interpolation and renormalization.
- Numerical decisions: Flip the second quaternion only on a negative dot and normalize the interpolant. Compare antipodal representatives and an exact knot with a direct matrix composition.
- Approximation: Normalized linear interpolation is the declared motion between turns. Compare all axes, including twist, against the same law at interior and exterior probes.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Reuse offsets prepared by update and the handle workspace. No probe rewrites authored station rotations. Compare first, permuted and repeated reads after changing and restoring a given flag.

- satisfied: false
