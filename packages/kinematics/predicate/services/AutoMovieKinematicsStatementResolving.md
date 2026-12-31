# src/services/AutoMovieKinematicsStatementResolving.ts#AutoMovieKinematicsStatementResolving.prepare

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Prepares a staging that was read for further questions, each one more statement with the names and moments of that staging, by [resolveStatement.prepare](../../src/internal/staging-reading/resolveStatement.ts). Any statement that makes no moment of its own can be asked, on any staging and rig. `src/services/AutoMovieKinematicsStatementResolving.test.ts` asks a lifting person, an excavator and a cord.

A staging can hold goals that were left out because a short arc reaches their heading. [settleWindings.recall](../../src/internal/staging-reading/settleWindings.ts) takes them out again by the statements that were read, so every other statement keeps its number. A question with two headings reads them in the scope of the staging and is told where it states no whole turn.

The input is a staging that was read and one statement that it does not hold, such as a condition or a frame to follow. The result has the form of the statements of that staging: their numbers of bodies, moments and frames, their rules for ranks and their findings. Those numbers exist only in the reading of a staging, which this package owns, so no other package can give them without a second reader. The staging stays as it is, and nothing is solved, because a question adds no unknown to a movement. What makes moments of its own, such as a group, a cycle or a relation with exclusions, is refused with the reason, since no clock was set for it.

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

The input is a staging that was read and one statement that it does not hold. The result is that statement with the numbers of the bodies, moments and frames of the staging, or the findings that say why it has none. These numbers and the rules by which names, ranks and tables are read belong to the reading of a staging, which is a part of this package. The answer comes from the same readers as every statement of a staging, so it has no rule of its own. A question sets no clock and moves nothing, so there is no unknown to solve.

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
