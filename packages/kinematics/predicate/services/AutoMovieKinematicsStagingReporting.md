# src/services/AutoMovieKinematicsStagingReporting.ts#AutoMovieKinematicsStagingReporting.IProps.onCorrections

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`IProps.onCorrections` is a caller-supplied sink invoked with raw per-cell correction excursion facts from `reportStaging` (`src/internal/staging-reporting/reportStaging.ts` -> `reportCorrections`). It is a generic reuse callback with no direct mass, gravity, equilibrium, or simulation calculation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: It is invoked only when corrections are reported and only passes already computed facts; no extra body, span, or physics work.
- Direct calculation: It receives the computed `ICorrectionFacts` directly; no additional evaluation.
- Solving: No solve or simulation in this callback.
- Decomposition: Facts are keyed per correction cell and passed once per report computation.
- Bounds: No numeric values are altered; tolerance findings stay in the report.
- Simplification: Lets a later report reuse unchanged cell excursion facts instead of duplicating cubic root solving.
- Approximation: Values are passed through exactly.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The callback itself is stateless and hands caller-owned content-keyed excursion facts back to the caller (Compiler) without retaining any cache inside Kinematics.

- satisfied: true

# src/services/AutoMovieKinematicsStagingReporting.ts#AutoMovieKinematicsStagingReporting.report

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`report` delegates to `reportStaging` (`src/internal/staging-reporting/reportStaging.ts`), which evaluates statement answers, limits, requested clearance pairs, comfort, and corrections over the compiled motion. It is generic over stagings and rigs, uses only Geometry, Interface, and explicit Physics clearance measurements when asked, and performs zero excluded mass, equilibrium, or load-bearing work: `reportStaging` sets `basis.masses = []`, `loadLimits` (`src/internal/staging-reporting/loadLimits.ts`) returns `[]` without invoking `sourcePress` or `prepareBearingMeasure`, and `sourceMeasure` (`src/internal/motion-measuring/sourceMeasure.ts`) reports `support`, `load`, and `volume` measures as excluded rather than running equilibrium or mass-support checks.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: Requested `staging.report` parts gate expensive sections (`corrections`, `removed`, `near`, `comfort`), and excluded mass, support, load, volume, and effort physics calculations perform zero work (`basis.masses = []`, `loadLimits` returns `[]`).
- Direct calculation: Statement answers, coordinate/root excursions (`compareCoordinate`, `compareRoot`), limits, and pairs are measured directly on the compiled curves and intervals.
- Solving: Reporting solves no animation poses and runs zero dynamics simulation starts, zero physics fallbacks, and zero weighing.
- Decomposition: Report separates per-statement answers, limits, requested clearance pairs, corrections, comfort, and removals; each requested section runs independently.
- Bounds: Findings preserve exact measured tolerances and report untested or undecided intervals explicitly without relaxing tolerances.
- Simplification: Caller-supplied `previousCorrections` reuses raw excursion facts strictly when full content keys match (every cubic coefficient of both curves plus interval and tolerance in `compareCoordinate.ts`, and full placement curve times and coefficients in `freeRootKey` of `reportCorrections.ts`), and `prepareRanges` reuses joint extrema only on matching cubics.
- Approximation: Measurements evaluate the compiled curves against declared tolerances and report unproved spans explicitly.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`report` is stateless across requests and retains no module-level or hidden cache. Explicit caller-supplied incremental inputs (`previousCorrections`, `ranges`) are keyed by exact curve content (coefficients, knots, intervals, and tolerances), so any curve edit misses the key and recomputes freshly to agree identically with an uncached report while passing fresh facts back via `onCorrections`.

- satisfied: true
