# src/services/AutoMovieKinematicsStatementResolving.ts#AutoMovieKinematicsStatementResolving.prepare

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Returns a lazy staging-scoped statement resolver `(statement) => ReturnType<typeof resolve>` for one immutable `IAutoMovieResolvedStaging` via `src/services/AutoMovieKinematicsStatementResolving.ts` -> `src/internal/staging-reading/resolveStatement.ts` (`resolveStatement.prepare`), reconstructing names, moments, and bounds once on the first question while isolating each question's operands and findings. Contains no motion-, action-, character-, or rig-specific branches. Verified across unrelated stagings (`PERSON_LIFTS_STAGING`, `EXCAVATOR_DIGS_STAGING`, and `stageCord`) with alternating absent/valid questions, order detachment, restore parity, and exact diagnostic parity against fresh `resolve` in `src/services/AutoMovieKinematicsStatementResolving.test.ts` (earlier checks, 6 files, 55/55 selected passed, plus `partRelations`, `isInForce`, `operand`, `motion-addition`, and S1).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: reviewed and applied. Defers `resolveStatement.prepare(staging)` lazily until the first question is asked (`0` setup reads when unused, `1` setup across 8 and 16 questions plus restore, vs `20/36` moment reads and `10/18` duration reads on repeated one-off `resolve` calls), and inside `recall(...)` uses a lazy `Set` for derived edges with `0/0` unnecessary `cuts` reads on 8 and 16 conditions + 3 named instants (down from `11/19`; verified in `AutoMovieKinematicsStatementResolving.test.ts` in earlier testing, 55/55 passed).
- Direct calculation: reviewed and applied. Reconstructs staging symbol, moment, and duration indices once and resolves each statement directly with zero pose solving or simulation.
- Solving: reviewed and not applicable. Zero solves or simulations run inside `prepare` or its returned resolver.
- Decomposition: reviewed and applied. Separates one-time staging-context reconstruction (`resolveStatement.prepare`) from isolated per-question resolution (`readAgainst` + `readMended`) while detaching `base.order` so temporary question moments never leak across calls.
- Bounds: reviewed and not applicable. Exact structural resolution against existing staging moments.
- Simplification: reviewed and applied. Exposing lazy `prepare(staging)` eliminates per-question `createReading`/`listStatements`/`recall`/`recallParts` rebuilds across multi-question series, and `src/internal/staging-reading/resolveStatement.ts` replaced `flatMap` spreads in `recall(...)` with a lazy `Set` for derived edges (`11/19 -> 0/0` unnecessary `cuts` reads; previously checked, 55/55 selected passed).
- Approximation: reviewed and not applicable. Exact structural resolution.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Reconstructs the staging context lazily once on the first question (`0` setup when unused, `1` setup across 8 and 16 questions, `0/0` unnecessary `cuts` reads via lazy `Set`), detaches temporary question state (`base.order`, fresh per-question findings), uses no global caches or `WeakMap`, requires zero playback solves, and matches fresh `resolve` outputs and diagnostics across alternating absent/valid questions and restore (`AutoMovieKinematicsStatementResolving.test.ts`, previously passed `55/55` selected).

- satisfied: true

# src/services/AutoMovieKinematicsStatementResolving.ts#AutoMovieKinematicsStatementResolving.resolve

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Resolves one standalone `IAutoMovieStagingStatement` against an already-read `IAutoMovieResolvedStaging` without mutating or recompiling the staging (`src/internal/staging-reading/resolveStatement.ts`), explicitly documenting that one-off `resolve` rebuilds the staging context and directing repeated callers to `AutoMovieKinematicsStatementResolving.prepare`. Contains no motion-, action-, character-, or rig-specific branches. Verified across `PERSON_LIFTS_STAGING`, `EXCAVATOR_DIGS_STAGING`, and `stageCord` in `src/services/AutoMovieKinematicsStatementResolving.test.ts` (earlier results across 935/935 Kinematics files, 6,391/6,391 tests, with a separate selection of 6 files, 55/55 selected passed).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: reviewed and applied. Serves single-question one-off calls directly while directing repeated callers to lazy `AutoMovieKinematicsStatementResolving.prepare(staging)` (`AutoMovieKinematicsStatementResolving.test.ts` contrasts one-off `20/36` moment reads and `10/18` duration reads against `prepare`'s single setup, and `recall(...)` incurs `0/0` unnecessary `cuts` reads on 8 and 16 conditions + 3 named instants, down from `11/19`; previously passed `55/55`).
- Direct calculation: reviewed and applied. Resolves statement names, frames, moments, and bounds directly with zero pose solving or simulation.
- Solving: reviewed and not applicable. Zero solves or simulations run inside `resolve`.
- Decomposition: reviewed and applied. Delegates directly to `resolveStatement.prepare(staging)(statement)`, separating staging-context reconstruction from single-statement resolution (`readAgainst` + `readMended`).
- Bounds: reviewed and not applicable. Exact structural resolution against existing staging moments.
- Simplification: reviewed and applied. Repeated-question callers use `AutoMovieKinematicsStatementResolving.prepare(staging)`, and `src/internal/staging-reading/resolveStatement.ts` replaced `flatMap` spreads in `recall(...)` with a lazy `Set` for derived edges (`11/19 -> 0/0` unnecessary `cuts` reads; previously checked, 55/55 selected passed).
- Approximation: reviewed and not applicable. Exact structural resolution.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Uses no global caches or `WeakMap`, shares `resolveStatement.prepare` with the public `AutoMovieKinematicsStatementResolving.prepare` multi-question entry point, eliminates unnecessary `cuts` reads in `recall(...)` via lazy `Set`, requires zero playback solves, and matches `prepare(staging)(statement)` outputs and diagnostics bit-for-bit across `PERSON_LIFTS_STAGING`, `EXCAVATOR_DIGS_STAGING`, and restore (`AutoMovieKinematicsStatementResolving.test.ts`, previously passed `55/55` selected).

- satisfied: true
