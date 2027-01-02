# src/services/AutoMovieKinematicsReportLocating.ts#AutoMovieKinematicsReportLocating.IProps.locationOf

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`IProps.locationOf` is an optional caller-supplied statement-location lookup used by `locateReport` when source locations are stored separately. It is a generic mapping callback with no mass, gravity, equilibrium or simulation work.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: Invoked once per distinct resolved statement when its location is needed, with results memoized locally in `locations`.
- Direct calculation: The callback returns a location directly; no curves or poses are evaluated.
- Solving: No coordinate/target solve or simulation.
- Decomposition: One statement maps to one location independently.
- Bounds: No numeric bound or tolerance is involved.
- Simplification: `locations` memoizes by statement object so repeated report entries do not re-ask the caller.
- Approximation: Exact location mapping.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The callback is memoized only inside one `locateReport` call via a local Map; no hidden/global cache is kept.

- satisfied: true

# src/services/AutoMovieKinematicsReportLocating.ts#AutoMovieKinematicsReportLocating.locate

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`locate` delegates to `locateReport` (`src/internal/condition-judging/locateReport.ts`), which updates statement locations in a stored report using `findDeclared`, `acceptsRun`, `intervalCoordinates`, `touchName` and phase-pose name reconstruction. It is a generic report-location pass independent of motion dynamics and performs no mass, gravity, equilibrium or simulation work.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: Work grows linearly with report entries; declarations are indexed once and missing entries keep prior locations with errors, with no excluded physics work.
- Direct calculation: Declared statement paths are matched directly by `findDeclared`; phase/track generated names are counted/collected through lightweight helpers.
- Solving: No motion coordinate or target is solved.
- Decomposition: Location lookup is per report entry, with local caches `phaseNames`, `counts` and `destinations` for repeated rules.
- Bounds: A report of another staging or a removed statement reports a reference error and keeps its last location; no numeric tolerance is changed.
- Simplification: `declaredAt`, `phaseNames`, `counts` and destination existence are memoized inside the call; unchanged entry objects are returned intact.
- Approximation: Exact structural location matching; no numeric approximation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`locate` builds fresh declaration/index caches per call and copies only changed statement entries; it retains no state between calls and never mutates the input report. Re-running after a source edit relocates all entries relative to the current staging.

- satisfied: true
