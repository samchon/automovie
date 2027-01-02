# src/services/AutoMovieKinematicsMotionChecking.ts#AutoMovieKinematicsMotionChecking.check

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`check` delegates to `checkStagedMotion` (`src/internal/staged-motion/checkStagedMotion.ts`), which walks curves, bodies, rig numbers, placements, orders, relations, events, instants and groups to reject malformed stored motions through `checkCurve`, `checkRigNumbers`, `checkPlacements`, `checkOrders` and `checkFrame`. It is a generic structural validator independent of actions/rigs, uses only Interface/Geometry helpers, and performs no mass, gravity, equilibrium or dynamics calculation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: A motion is walked once; a member that fails an earlier rule is skipped by `watched` in dependent checks, and no excluded physics paths run.
- Direct calculation: Structural checks directly verify times, widths, indices, counts, body identities and event ordering from the stored fields.
- Solving: No coordinates, targets or joint limits are solved; no simulation or physics fallback exists.
- Decomposition: Validation is split by curve, rig, placement, order, relations/events/instants/groups, and each check reports at its own path.
- Bounds: Curve/quaternion checks use finite/interval bounds and report `undecided` when a quaternion length cannot be bounded; no tolerance is relaxed.
- Simplification: `checkStagedMotion` stops dependent order checks when a prior structure failed, so one fault yields one finding.
- Approximation: Checks are exact structural/interval tests; quaternion norm bounds are proven intervals, with unresolved pieces reported `undecided`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`check` is stateless and tests the supplied motion once; it keeps no cache and returns the same motion object on success, so readers can reuse the result without re-testing. Findings are produced from the current motion only.

- satisfied: true
