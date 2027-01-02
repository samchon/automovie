# src/services/AutoMovieKinematicsStagingReading.ts#AutoMovieKinematicsStagingReading.defaultRank

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`defaultRank` returns `DEFAULT_RANKS[of]` (`src/internal/staging-reading/DEFAULT_RANKS.ts`) for `relation`, `clearance`, `balance`, and `other`. It is a constant lookup table independent of rigs and actions, with no mass, gravity, equilibrium, or simulation calculation; the `balance` key only names a rank constant.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: One table lookup; no body, span, or physics work.
- Direct calculation: Returns the constant rank value directly.
- Solving: No solve or simulation.
- Decomposition: No decomposition needed.
- Bounds: Constant values only; no tolerance.
- Simplification: Shares one frozen rank table across readers.
- Approximation: No numeric approximation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`defaultRank` is stateless and lets all readers use one shared rank table without per-statement preparation.

- satisfied: true

# src/services/AutoMovieKinematicsStagingReading.ts#AutoMovieKinematicsStagingReading.locate

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`locate` delegates to `locateDeclared(leftOut, segments)` (`src/internal/staging-reading/locateDeclared.ts`), mapping a text-reading path back to the declaration path accounting for omitted entries. It is a generic structural mapping utility with no dynamics calculation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: Maps one segment list; no body, span, or physics work.
- Direct calculation: Path segments are mapped directly through the omitted-entry list.
- Solving: No solve or simulation.
- Decomposition: Address segments are adjusted in order.
- Bounds: No numeric tolerance.
- Simplification: Reuses `leftOut` metadata rather than re-reading the declaration.
- Approximation: Exact structural mapping.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`locate` is stateless and its result is reused by all finding-location callers.

- satisfied: true

# src/services/AutoMovieKinematicsStagingReading.ts#AutoMovieKinematicsStagingReading.read

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`read` delegates to `readStaging` (`src/internal/staging-reading/readStaging.ts`), which resolves names, groups, cycles, geometric frames, and statements into an `IAutoMovieResolvedStaging` across arbitrary rigs and actions using Geometry and Interface only. Excluded physical declarations are rejected at the declaration boundary: `resolveFrame` (`src/internal/staging-reading/resolveFrame.ts`) rejects `mass` frames with `unsupported`, `plainNumber` (`src/internal/staging-reading/plainNumber.ts`) rejects gravity-derived `pendulum` numbers with `unsupported`, and `readBody` (`src/internal/staging-reading/readBody.ts`) rejects `simulates` loose-simulation entries with `unsupported`, performing zero gravity, mass, equilibrium, or loose-simulation calculation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: Work grows with statement occurrences with localized fault isolation, and excluded `mass`, `pendulum`, and `simulates` declarations are rejected in O(1) with zero mass, gravity, inertia, or equilibrium work.
- Direct calculation: Name-to-index resolution, cycle unrolling, symmetries, ranks, and defaults are resolved directly without solving motion curves.
- Solving: No coordinate or target solve runs, with zero dynamics starts, zero physics fallbacks, and zero weighing.
- Decomposition: Staging is split into bodies, moments, durations, groups, cycles, choices, statements, and occurrences, each read and mended independently.
- Bounds: Invalid fields are mended or omitted with localized findings in deterministic author order without altering motion tolerances.
- Simplification: `mapChanged` retains unchanged AST nodes, cycle unrolling shares one declaration across passes, and `readStaging` avoids rebuilding unchanged groups.
- Approximation: Exact structural resolution and deterministic numeric evaluation; no approximate sampling.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`read` is completely stateless per call, builds a fresh `IAutoMovieResolvedStaging` with zero module-level cache, and produces identical results and ordered findings across repeated reads.

- satisfied: true
