# src/services/AutoMovieKinematicsPathPlaying.ts#AutoMovieKinematicsPathPlaying.play

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`play` delegates to `playWay` (`src/internal/path-playing/playWay.ts`), which evaluates spatial place, attitude, and progress curves over time and applies explicitly authored heading and bank curves across arbitrary rigs and actions. Excluded gravity-driven equilibrium banking (`balanceWay`, `leanWay`, `easeLean`, and gravity-relative `rest`) has been removed from `playWay.ts`: passing `balance` or a `{ type: "balanced" }` bank emits an explicit `uncalculated` finding and plays upright or with authored curves only, performing zero gravity, mass, or equilibrium work.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: `playWay` unrolls repeated curves only when `repeats !== undefined`, evaluates only requested authored heading and bank curves, and executes zero gravity, mass, equilibrium, or dynamics work.
- Direct calculation: Place, progress, and attitude cubics plus authored heading and bank curves are composed directly via `composeWay`, `turnWay`, and `playFinest`.
- Solving: No free coordinate is solved, with zero dynamics starts, zero physics fallbacks, and zero weighing.
- Decomposition: Place composition and attitude composition run independently; authored heading and bank turns combine cleanly in `turnWay`.
- Bounds: `playFinest` doubles piece counts up to `MOST_PIECES` until the proven distance or angle error bound meets `tolerance.distance` / `tolerance.angle`; coarse or unrepresentable fits emit explicit findings without relaxing tolerances.
- Simplification: `composeWay` composes place and progress directly, `playFinest` stops at the first fitting subdivision, and `unrollPieces` expands repeats at most once.
- Approximation: Cubic-of-cubic composition is bounded conservatively by `playFinest`/`composeWay`/`turnWay`; fallback `stay` reports exact bounding error extents and clamps progress to `[0, 1]`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`play` is completely stateless per call, prepares its played time-domain cubics once before playback with zero retained cache, and produces curves whose forward, reverse, and arbitrary seeks agree identically.

- satisfied: true
