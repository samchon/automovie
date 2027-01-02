# src/services/AutoMovieKinematicsControlLimits.ts#AutoMovieKinematicsControlLimits.check

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`check` delegates to `exclusiveControls` (`src/internal/staged-motion/exclusiveControls.ts`), a rig-agnostic scan of scalar cubic control curves for intervals with too many active members. It reads controls through the supplied `read` callback, changes no motion, uses Geometry cubic evaluation alone, and performs no gravity, mass, equilibrium or simulation work; it is not tailored to any action, body or model.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: An empty `limits` list returns immediately with zero reads; each distinct member is read at most once via `memberKey`/`readOnce`, and only members of limits with enough active intervals proceed.
- Direct calculation: Cubic pieces are read directly by `AutoMovieGeometryCubicPieceOperations` to find active intervals, including `repeats.rise`, `terminal`, right-sided endpoints and tangent touches.
- Solving: No free coordinate is solved; no dynamics, physics fallback or weighing is used.
- Decomposition: Each limit is independent, and only unresolved limits with `resolved.length > limit.maxActive` build a boundary grid from their own active sets.
- Bounds: Active-set boundaries are computed from polynomial roots and `instantWidth`; isolated touches count at their instant, and unresolved members are reported without changing any motion.
- Simplification: Distinct controls are cached by member key for the call and single active intervals are merged on a canonical grid instead of resampling time.
- Approximation: Exact cubic roots/interval decomposition is used; no interpolation of curves is introduced, and `near` only collapses equal boundary times within representable precision.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`check` keeps its `cache` Map local to one call, performs no preparation outside that call, and rebuilds results from the supplied `read` callback whenever called; it has no global or hidden persistent state.

- satisfied: true
