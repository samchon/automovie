# src/services/AutoMovieKinematicsMotionChecking.ts#AutoMovieKinematicsMotionChecking.check

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Validates the structural integrity of a serialized or compiled `IAutoMovieStagedMotion` in one pass before playback (`src/internal/staged-motion/checkStagedMotion.ts`). General across all rigs, motions, loose parts, and empty/instant motions, with no motion- or rig-specific branches and zero pose solves.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: reviewed and applied. Stops before walking when `interval.start > interval.end`, skips `checkOrders` when body rig or placement validation already reported errors (`!broken`), and validates `repeats.count` directly in O(1) without enumerating up to `Number.MAX_SAFE_INTEGER` passes.
- Direct calculation: reviewed and applied. Single linear structural walk over curves, bodies, orders, relations, events, instants, and groups using `Set<string>` for duplicate body IDs and exact polynomial/norm checks.
- Solving: reviewed and not applicable. Pure structural validation with zero solving or simulation.
- Decomposition: reviewed and applied. Delegates curve, rig-number, placement, order, and frame checks to dedicated validators in `src/internal/staged-motion/`.
- Bounds: reviewed and applied. Validates finite/representable arithmetic bounds, quaternion norm bounds (`1e-6` endpoint tolerance and chord-length interior bound), and strict monotonicity of `times`, `events`, and `opened`.
- Simplification: reviewed and applied. Uses `pointsAt` range checks and `watched` flag to avoid cascading secondary order diagnostics when placement data is damaged, `src/internal/staged-motion/checkStagedMotion.ts` reuses mutable `curvePath`/`path` arrays on clean validation (cloning `[...segments]` only when an error is recorded), and `src/internal/staged-motion/checkFrame.ts` defers `ancestors` `Set` allocation until `frame.type === "derived"`.
- Approximation: reviewed and not applicable. Exact structural and conservative quaternion-norm validation with `undecided` reported when quaternion length cannot be bounded.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Returns the exact input `motion` reference on success with reusable segment paths on clean motions, O(1) repeat validation, zero `orders` reads on broken motions, no global cache or `WeakMap`, zero playback solves, and exact edit/restore identity.

- satisfied: true
