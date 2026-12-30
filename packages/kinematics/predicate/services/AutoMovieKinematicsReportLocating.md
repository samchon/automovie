# src/services/AutoMovieKinematicsReportLocating.ts#AutoMovieKinematicsReportLocating.IProps.locationOf

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Optional caller-supplied callback on `AutoMovieKinematicsReportLocating.IProps` invoked by `locateReport` (`src/internal/condition-judging/locateReport.ts`) for each matched `IAutoMovieStagingStatement` to resolve its current source location when the compiler stores locations externally. Contains no motion-, action-, character-, or rig-specific assumptions. Previously checked in `src/services/AutoMovieKinematicsReportLocating.test.ts` (`locationOf skips unmatched entries, memoizes repeated statements, and returns report by identity when locations match`, previously passed `8/8`, with 935/935 files and 6,391/6,391 tests passing across Kinematics).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: reviewed and applied. `locateReport` invokes `props.locationOf(declared)` only when `declaredAt(entry.statement)` matches a statement in `staging` and `props.locationOf !== undefined`, making zero calls for missing/unmatched report entries (`missCalls === 0`) and memoizing repeated occurrences of the same statement (`calls === 1` for duplicate matched entries in `AutoMovieKinematicsReportLocating.test.ts`, previously passed `8/8`).
- Direct calculation: reviewed and applied. Direct O(1) callback dispatch per unique matched declared statement.
- Solving: reviewed and not applicable. No unknowns are solved and no simulation runs.
- Decomposition: reviewed and applied. Decouples location storage (owned by Compiler) from statement address matching (owned by Kinematics `locateReport`).
- Bounds: reviewed and not applicable. Invoked at most once per unique matched statement in `report.statements`.
- Simplification: reviewed and applied. Direct function reference with zero wrapper allocation and call-local `locations` `Map` memoization.
- Approximation: reviewed and not applicable. Exact source location lookup.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Injected per call with call-local memoization per `declared` statement (`locations` `Map` in `src/internal/condition-judging/locateReport.ts`, verified `calls === 1` and `missCalls === 0` in `AutoMovieKinematicsReportLocating.test.ts`, previously passed `8/8`) and no global caches or `WeakMap`, requiring zero playback solves.

- satisfied: true

# src/services/AutoMovieKinematicsReportLocating.ts#AutoMovieKinematicsReportLocating.locate

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Re-binds source locations on an existing `IAutoMovieStagingReport` against the current `IAutoMovieStaging` declaration (including generated addresses for relation exclusions, sticking/solid meeting touches, group bindings, and shared coordinate tracks) via `src/internal/condition-judging/locateReport.ts`. Contains no motion-, action-, character-, or rig-specific branches. Delegates address lookup to `findDeclared`, touch naming to `touchName`, and interval coordinate counting to `intervalCoordinates`; `src/services/AutoMovieKinematicsReportLocating.test.ts` tests track ordinals (`reads === 0`), sticking/solid meetings, authored-ordinal precedence, unmatched statement errors, `locationOf` memoization, and unchanged-report identity (previously passed `8/8`, with 935/935 files and 6,391/6,391 tests passing across Kinematics).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: reviewed and applied. Counts `IAutoMovieStagingIntervalTracks` coordinates lazily via `intervalCoordinates(source).size` without reading values or preparing keys (`reads === 0`), skips `locationOf` on unmatched entries (`missCalls === 0`), and preserves unmatched report entries with errors instead of recomputing the staging report (`AutoMovieKinematicsReportLocating.test.ts` previously passed `8/8`).
- Direct calculation: reviewed and applied. Resolves addresses by tree/map lookup (`findDeclared`) and regex/ordinal checks in `generates` with zero motion solving or simulation.
- Solving: reviewed and not applicable. Zero solves or simulations run inside `locate`.
- Decomposition: reviewed and applied. Separates report relocation from motion compilation so line-number edits above a staging never trigger recompilation.
- Bounds: reviewed and not applicable. Exact statement-address matching.
- Simplification: reviewed and applied. `src/internal/condition-judging/locateReport.ts` caches `destinations` group existence and `props.locationOf(declared)` in call-local `Map`s, reuses `entry` by reference whenever `location === entry.location`, and allocates `statements` lazily via copy-on-write so reports whose locations already match return unchanged by identity (`assert.equal(same, clean)` in `AutoMovieKinematicsReportLocating.test.ts`, previously passed `8/8`).
- Approximation: reviewed and not applicable. Exact address matching.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Memoizes `intervalCoordinates(source).size` (`counts`), `destinations` group existence, and `props.locationOf(declared)` (`locations`) per `locate` call, returns the exact input `report` unchanged by identity when locations match (`same === clean`), leaves the input unmutated, and uses no global caches or `WeakMap`, requiring zero playback solves (`AutoMovieKinematicsReportLocating.test.ts` previously passed `8/8`).

- satisfied: true
