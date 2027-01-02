# src/services/AutoMovieKinematicsEasedStep.ts#AutoMovieKinematicsEasedStep.shape

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`shape` delegates to `shapeEasedStep` (`src/internal/path-timing/shapeEasedStep.ts`), which rejects products outside `[0, 3)` through `refuseProduct` and otherwise computes `easedStep(peak)` and `answerEasedStep` in closed form. It is a general scalar motion primitive independent of any rig, action or body, and it performs no mass, gravity, equilibrium or simulation calculation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: Only the scalar peak/share or product is computed; no body, channel or span work occurs, and an invalid product is refused before shaping.
- Direct calculation: `easedStep`/`answerEasedStep` evaluate the three-piece cubic step directly from `peak`; no curve or pose search runs.
- Solving: The share for a product is solved with a single closed-form root (`answerEasedStep`) and no iterative solver, dynamics start or physics fallback.
- Decomposition: The step is split into three polynomial pieces by `easedStep`; there are no further bodies or spans to couple.
- Bounds: The product is restricted to `[0, 3)` because product `3` and above cannot meet a positive share without reversing; zero acceleration jump is enforced at both ends.
- Simplification: The three-piece form reuses its shared formulas, and `shape` returns the single step representation with no duplicated easing implementation.
- Approximation: The shape is an exact cubic formula and the product-to-share inversion is algebraic, with no interpolation fit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`shape` is stateless, computes only from `props`, reuses the shared `easedStep` formulation for all time and target callers, and retains no cache or prepared state between calls.

- satisfied: true
