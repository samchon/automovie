# src/services/AutoMovieKinematicsEasedStep.ts#AutoMovieKinematicsEasedStep.shape

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Shapes a unit three-piece C2 eased step (zero speed and acceleration at both endpoints, peak speed at `peak`) and evaluates either the share directly or the inverse share matching a requested speed-time-distance `product` (`src/internal/path-timing/shapeEasedStep.ts`, `prepareEasedStep.ts`, `easedShare.ts`). Pure scalar timing primitive independent of any rig, joint, or action. Solves only a fixed-step 1D monotone cubic root (`solveCubicBranch`) when `meets.type === "product"`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: reviewed and applied. Refuses out-of-range `product < 0 || product >= 3` before constructing the peak profile, and evaluates only the requested `share` or `product` branch without allocating curves or multi-variable systems.
- Direct calculation: reviewed and applied. Computes `bends`, `thirds`, `greatest`, and `meets.type === "share"` directly from closed-form cubic piecewise formulas; maps `product === 0` directly to `share = 1, done = 1`; solves `meets.type === "product"` via closed-form asymptotic seed + two fixed Halley steps + one Newton polish (`solveCubicBranch` in `easedShare.ts`) with exact float64 bisection guard only if rounding underestimates `product`.
- Solving: reviewed and applied. Solves only the 1D monotone scalar cubic `w^2 (3 - w) = p` when `meets.type === "product"` with `0 < product < 3`; no simulation or multi-DOF search runs.
- Decomposition: reviewed and applied. Separates peak-dependent profile construction (`easedStep(peak)` / `prepareEasedStep(peak)`) from target query evaluation (`answerEasedStep`).
- Bounds: reviewed and applied. Rejects `product >= 3` and `product < 0` explicitly before solving and enforces `peak` in `[1/3, 2/3]`.
- Simplification: reviewed and applied. `src/internal/path-timing/shapeEasedStep.ts` evaluates one-shot `shape` directly without allocating a throwaway `prepareEasedStep` closure, while hot multi-query callers (`prepareUnitStep.ts`, `boundApproaches.ts`, `assumeApproaches.ts`) reuse `easedStep(peak)` and `preparePeakShapes` per peak.
- Approximation: reviewed and not applicable. The piecewise cubic defines the step. Finding its branch uses binary64 arithmetic and does not require resampling the step.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless pure scalar law with no global cache or `WeakMap`, acting as the single shared eased-step law across path timing and approach laying, requiring zero playback solves.

- satisfied: true
