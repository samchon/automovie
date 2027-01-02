# src/services/AutoMovieKinematicsPoseSolve.ts#AutoMovieKinematicsPoseSolve.bind

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`bind` returns `solvePose.prepare()` (`src/internal/pose-solve/solvePose.ts`) when `kept` is requested, else `solve`; both share the same generic geometric pose solver over arbitrary rigs, statements, ties, additions, joint limits, and requested solid clearances. Mass, centre-of-mass, support-edge, and body-weighing constraints have been removed from `stateProblem` (`src/internal/pose-solve/stateProblem.ts`) and `readState` (`src/internal/pose-solve/readState.ts`), so every pose solve is justified solely by unmet geometric targets or joint limits with zero gravity, mass, or equilibrium work.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: Only the part's unknown bodies, coordinates, and active geometric statements are processed; `stateProblem` constructs empty `masses` and `readState` skips excluded mass/equilibrium rows, doing zero excluded physics work.
- Direct calculation: Direct closed-form shortcuts in `tryDirect` resolve linear, keyed, and single-axis geometric cases before iterative search.
- Solving: Remaining free root and joint coordinates are solved by ranked damped steps (`searchPose`) under geometric targets, rig joint limits, couplings, and requested clearances, with zero dynamics starts, zero physics fallbacks, and zero weighing.
- Decomposition: `stateProblem` decomposes statements, ties, additions, kept frames, joints, bends, limbs, and speeds into ranked geometric phases (`phase 0` through `phase 3`) with no mass phase.
- Bounds: `rounds` and declared step tolerances bound iteration; `stopped` reports `settled`, `stalled`, or `rounds`, and misses and opponents are re-measured on the final pose without relaxing tolerances.
- Simplification: Request-scoped `bind({ kept: true })` indexes `preparePoseRig` layouts once per rig and reuses the settled pose problem for `rounds === 0` rate follow-up queries on identical immutable inputs.
- Approximation: Linearized steps are bounded by convergence and round limits and verified by final re-measurement so stalled or budget-exhausted solves report exact residual misses.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`bind` creates an explicit, caller-owned request-scoped solver with zero module-level or cross-request state; `solvePose.prepare()` guards re-entrancy (`busy`) and reuses the last reading solely when `rounds === 0` and full structural equality (`sameInputs`, `sameValue(beginPose(next), state.pose)`) confirms identical inputs within the same play, always producing the exact result of a fresh `solve`.

- satisfied: true

# src/services/AutoMovieKinematicsPoseSolve.ts#AutoMovieKinematicsPoseSolve.solve

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`solve` delegates to `solvePose`/`perform` (`src/internal/pose-solve/solvePose.ts`), which builds `stateProblem` (`src/internal/pose-solve/stateProblem.ts`) and searches ranked geometric pose constraints (`searchPose`, `readState`). It is generic across rigs and actions, uses only Geometry, Interface, and explicit Physics clearance queries when requested, and performs zero mass, centre-of-mass, equilibrium, or body-weighing work (`stateProblem` ignores `props.masses`, builds no `mass` frames or phase-4 support rank, and `readState` no longer invokes `massRows`).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: Only the part's unknown bodies, coordinates, and active statements are processed, bounded by `rounds`, with zero mass, gravity, volume, equilibrium, or unrequested collision work.
- Direct calculation: Closed-form shortcuts in `tryDirect` handle linear, keyed, and one-axis geometric cases before iterative search.
- Solving: Free root and joint coordinates are solved by ranked damped steps strictly for unmet geometric targets, joint limits, couplings, and requested clearances, with zero dynamics starts, zero physics fallbacks, and zero weighing.
- Decomposition: `stateProblem` splits statements, ties, additions, kept frames, joints, bends, limbs, and speeds into ranked geometric phases (`phase 0` through `phase 3`).
- Bounds: `rounds` and declared tolerances bound iteration; `stopped` reports `settled`, `stalled`, or `rounds`, and misses and opponents are measured on the returned pose without tolerance relaxation.
- Simplification: Ranked rows use analytic derivatives, `foldPins`/`keyedDrive` and `tryDirect` avoid iteration where safe, and `prepareGround`/`prepareSweepPlan` share per-pose sweeps.
- Approximation: Linearized steps converge within declared tolerances or stop explicitly with `stalled`/`rounds`; final answers re-measure every statement and report exact residuals.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`solve` is completely stateless per call, building `stateProblem` and `prepareGround` locally with no module-level or cross-request cache and returning fresh poses that agree identically across repeated calls.

- satisfied: true
