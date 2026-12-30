# src/services/AutoMovieKinematicsStagingReporting.ts#AutoMovieKinematicsStagingReporting.IProps.onCorrections

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Optional callback on `AutoMovieKinematicsStagingReporting.IProps` invoked by `reportStaging` (`src/internal/staging-reporting/reportStaging.ts`) via `reportCorrections` to hand back raw per-cell correction excursion facts (`ICorrectionFacts`) so a caller can pass them back as `previousCorrections` on a subsequent edited report. Contains no motion-, action-, character-, or rig-specific logic. `reportCorrections.ts` retains complete span differences in `nextRoots` / `nextCells` so implicit growth early-stop never poisons reusable cache entries. Earlier checks passed (935/935 Kinematics files, 6,391/6,391 tests) including the control (`onCorrections and previousCorrections reuse excursion facts with zero calls when unused and preserve edit/restore parity`).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: reviewed and applied. Invoked when `"corrections"` is requested in `staging.staging.report` (`isAsked("corrections")`) or when implicit base-growth checking runs (`reportStaging.ts` forwards `correctionReuse` to `reportCorrections(basis, reads, implicit, correctionReuse)`), with zero calls when neither runs (`AutoMovieKinematicsStagingReporting.test.ts`, previously passed); under `#8165`, implicit-growth runs stop coordinate comparison after `<= 1` witness cell per covered base interval (`reportStaging.test.ts`, 4 and 8 joints, previously passed).
- Direct calculation: reviewed and applied. Direct callback invocation delivering raw facts already computed by `reportCorrections`.
- Solving: reviewed and not applicable. Zero solves or simulations run inside the callback hook itself.
- Decomposition: reviewed and applied. Decouples cross-edition persistence (owned by Compiler) from stateless report generation (owned by Kinematics).
- Bounds: reviewed and not applicable. Invoked at most once per `report` call.
- Simplification: reviewed and applied. Allocates `correctionReuse` object only when `previousCorrections` or `onCorrections` is defined, and `reportStaging.ts` indexes `asked` in `askedSet: ReadonlySet | null`.
- Approximation: reviewed and not applicable. Exact raw fact forwarding.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Enables caller-owned cross-edit reuse of correction excursion facts (wired by Compiler `registerPasses.ts:317-320` and forwarded to implicit-fade `reportCorrections`) without any global cache or `WeakMap` inside Kinematics, preserving zero calls when unused and exact edit/restore parity (`AutoMovieKinematicsStagingReporting.test.ts`, previously passed).

- satisfied: true

# src/services/AutoMovieKinematicsStagingReporting.ts#AutoMovieKinematicsStagingReporting.report

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Measures a finished `IAutoMovieStagedMotion` against its `IAutoMovieResolvedStaging` and `IAutoMovieResolvedSchedule` to produce a complete `IAutoMovieStagingReport` (per-statement answers, limits, clearance pairs, optional corrections, removed shares, and comfort) via `src/internal/staging-reporting/reportStaging.ts`. Contains no motion-, action-, character-, or rig-specific branches. Reuses `props.reads` (or calls `AutoMovieKinematicsStatementReads.find`), `props.measured`, `props.ranges`, `props.violations`, `props.untested`, and `props.previousCorrections`; `src/services/AutoMovieKinematicsStagingReporting.test.ts` and `src/internal/staging-reporting/reportStaging.test.ts` test path following, heading misses, follower rigs, `#8165` implicit growth early-stop across 4 and 8 joints, and `onCorrections`/`previousCorrections` reuse with edit/restore parity on `slide`, `hinge`, `drawChain`, `drawFollowers`, and `writeBoom`. Earlier checks passed (935/935 Kinematics files, 6,391/6,391 tests).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: reviewed and applied. Refuses immediately when `motion.staging !== id`, skips detailed `reportCorrections` unless `isAsked("corrections")`, and when only implicit base-growth proof is needed (`corrections === null && laid && laid !== motion`), maps each body to its live base `statementInterval` windows (`implicit: Map<number, IAutoMovieMotionInterval[]>`) so `reportCorrections.ts` pre-filters `times` with `needed(interval)` before calling `compareCoordinate(..., pending)`, returns early when `!times.some(needed)` or `!pending.length`, and early-stops `roots` once every base window has a witness while retaining full `nextRoots` entries for reuse (`reportStaging.test.ts`, 4 and 8 joints). Also skips `reportRemoved` unless `isAsked("removed")`, skips `AutoMovieKinematicsStatementReads.find` when `props.reads` is supplied, and reuses `props.measured`, `props.ranges`, and `props.previousCorrections` (`AutoMovieKinematicsStagingReporting.test.ts` previously passed).
- Direct calculation: reviewed and applied. Evaluates compiled motion curves and precomputed check ranges directly with zero pose solving or physical simulation.
- Solving: reviewed and not applicable. Zero solves or simulations run inside `report`.
- Decomposition: reviewed and applied. Separates optional report sections (`corrections`, `removed`, `comfort`) and builds shared per-report lookup indices (`context`, `instants`, `growth`, `shifts`, `statementsAt`) once across all statements.
- Bounds: reviewed and applied. Reuses tolerance-certified bounds (`prepareRanges`, `measured`), aligns `pairLaw.ts` solid slack with `solidSlack(allowed)` (`src/internal/staging-reporting/solidSlack.ts`), and reports `untested` where required inputs (`laid`, `wanted`) are absent rather than fabricating passes.
- Simplification: reviewed and applied. `src/internal/staging-reporting/reportStaging.ts` hoists one shared `empty` basis object (`const empty = held.length ? { ...basis, held: [] } : basis;`), replaces linear `asked.includes(part)` with `askedSet: ReadonlySet | null`, and tracks per-body base intervals (`implicit` `Map`); `reportCorrections.ts` and `compareCoordinate.ts` pre-filter `times` and early-stop coordinate and root loops once `pending` is empty while preserving full `nextRoots` entries.
- Approximation: reviewed and applied. Measures finished curves within staging tolerances and reuses exact cubic-matched `props.ranges` and `previousCorrections` cells only when matching cubics agree.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Reuses `props.reads`, `props.measured`, `props.ranges`, `props.violations`, and `props.previousCorrections`/`onCorrections` (including implicit base-fade `reportCorrections` and hoisted `empty` basis) with no global caches or `WeakMap`, prepares `context`, `instants`, `growth`, `shifts`, and `statementsAt` once per report, requires zero playback solves, and preserves exact edit/restore parity (`AutoMovieKinematicsStagingReporting.test.ts` previously passed).

- satisfied: true
