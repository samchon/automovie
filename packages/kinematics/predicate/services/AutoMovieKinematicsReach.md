# src/services/AutoMovieKinematicsReach.ts#AutoMovieKinematicsReach.bound

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`bound` delegates to `chainBetween` and `boundChain` (`src/internal/reach/chainBetween.ts`, `boundChain.ts`), computing conservative distance/turn bounds from a rig, two frames and free coordinate set. It is a general rig-only geometric query with no action or body-name specialization and no mass, gravity, equilibrium or simulation work.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: Only joints between the two frames are swept/read; all other coordinates use fixed values and off-chain coordinates are skipped by `skip`/`fillLink`.
- Direct calculation: `chainBetween` walks the tree path and uses `readReachJoint`/`sweepFrames` directly; `boundChain` propagates reach through interval geometry without solving a pose.
- Solving: No coordinate is solved; only interval reach bounds are propagated, with no dynamics simulation or physics fallback.
- Decomposition: The path is split at shared ancestors and turning/sliding stations, grouping consecutive turns at the same centre before `extendReach`.
- Bounds: Triangle inequality and slide/turn intervals bound least/most distance; `WIDENING` adds ~4,000 roundings of all lengths, and turn is capped at 180 degrees.
- Simplification: Consecutive turns around one centre are merged into one reach point, and off-chain coordinates are not scanned.
- Approximation: Bounds are conservative interval enclosures; feasibility inside the bounds is not claimed, and widening accounts for binary64 rounding.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`bound` is stateless and computes from the supplied rig/frame pair each call; it retains no cache. Shared `sweepFrames`/`linkChain` helpers are used without hidden state between calls.

- satisfied: true
