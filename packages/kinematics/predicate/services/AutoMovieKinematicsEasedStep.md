# src/services/AutoMovieKinematicsEasedStep.ts#AutoMovieKinematicsEasedStep.shape

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Shapes a unit three-piece C2 eased step (zero speed and acceleration at both endpoints, peak speed at `peak`) and evaluates either the share directly or the inverse share matching a requested speed-time-distance `product` (`src/internal/path-timing/shapeEasedStep.ts`, `prepareEasedStep.ts`, `easedShare.ts`). Pure scalar timing primitive independent of any rig, joint, or action (`src/services/AutoMovieKinematicsEasedStep.test.ts`, tested across five peaks `[1/3, 0.4, 0.5, 0.55, 2/3]`, symmetry, minimum-jerk parity, product inversion, refusal-before-solve, and repeated query parity). Solves only a fixed-step 1D monotone cubic root (`solveCubicBranch`) when `meets.type === "product"`. Full `AutoMovieKinematicsEasedStep.test.ts` passed in the earlier suite (935/935 Kinematics files, 6,391/6,391 tests), and the updated `shapeEasedStep.ts` and refusal/parity tests passed all 31 selected cases across seven files in earlier local checks.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: reviewed and applied. Refuses out-of-range `product < 0 || product >= 3` before constructing the peak profile (`peakReads === 1` verified in `AutoMovieKinematicsEasedStep.test.ts`, previously passed), and evaluates only the requested `share` or `product` branch without allocating curves or multi-variable systems.
- Direct calculation: reviewed and applied. Computes `bends`, `thirds`, `greatest`, and `meets.type === "share"` directly from closed-form cubic piecewise formulas; maps `product === 0` directly to `share = 1, done = 1`; solves `meets.type === "product"` via closed-form asymptotic seed + two fixed Halley steps + one Newton polish (`solveCubicBranch` in `easedShare.ts`) with exact float64 bisection guard only if rounding underestimates `product`.
- Solving: reviewed and applied. Solves only the 1D monotone scalar cubic `w^2 (3 - w) = p` when `meets.type === "product"` with `0 < product < 3`; no simulation or multi-DOF search runs.
- Decomposition: reviewed and applied. Separates peak-dependent profile construction (`easedStep(peak)` / `prepareEasedStep(peak)`) from target query evaluation (`answerEasedStep`).
- Bounds: reviewed and applied. Rejects `product >= 3` and `product < 0` explicitly before solving (`AutoMovieKinematicsEasedStep.test.ts`) and enforces `peak` in `[1/3, 2/3]`.
- Simplification: reviewed and applied. `src/internal/path-timing/shapeEasedStep.ts` evaluates one-shot `shape` directly without allocating a throwaway `prepareEasedStep` closure, while hot multi-query callers (`prepareUnitStep.ts`, `boundApproaches.ts`, `assumeApproaches.ts`) reuse `easedStep(peak)` and `preparePeakShapes` per peak (previously checked).
- Approximation: reviewed and not applicable. Exact cubic piecewise step formula with float64 root accuracy verified to `1e-6` in share and `1e-9` in value/product (`AutoMovieKinematicsEasedStep.test.ts`, previously passed).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless pure scalar law with no global cache or `WeakMap`, acting as the single shared eased-step law across path timing and approach laying (`prepareUnitStep`, `boundApproaches`, and `assumeApproaches` reuse prepared peak profiles per peak via `easedStep`/`preparePeakShapes` while one-shot public `shape` avoids throwaway closures and preserves bit-identical repeated query parity in `AutoMovieKinematicsEasedStep.test.ts`, previously passed, with 935/935 files and 6,391/6,391 tests passing across Kinematics), requiring zero playback solves.

- satisfied: true
