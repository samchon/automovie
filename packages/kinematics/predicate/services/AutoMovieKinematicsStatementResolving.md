# src/services/AutoMovieKinematicsStatementResolving.ts#AutoMovieKinematicsStatementResolving.prepare

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

For oscillating keys the input to resolution includes the offsets of the extrema. It expects both coordinates to use the existing moments at 0.5, 1.5 and 2.5 s. Their excursions are 16, −8, 4 and −8, 4, −2 respectively. Changing the period to 3 s would require another clock. This is a statement lookup against an existing reading. Computing a physical trajectory cannot supply a missing declared moment.

Prepares a staging that was read for further questions, each one more statement with the names and moments of that staging, by [resolveStatement.prepare](../../src/internal/staging-reading/resolveStatement.ts). Any statement that makes no moment of its own can be asked, on any staging and rig.

A staging can hold goals that were left out because a short arc reaches their heading. [settleWindings.recall](../../src/internal/staging-reading/settleWindings.ts) takes them out again by the statements that were read, so every other statement keeps its number. A question with two headings reads them in the scope of the staging and is told where it states no whole turn.

The input is a staging that was read and one statement that it does not hold, such as a condition or a frame to follow. The result has the form of the statements of that staging: their numbers of bodies, moments and frames, their rules for ranks and their findings. Those numbers exist only in the reading of a staging, which this package owns, so no other package can give them without a second reader. The staging stays as it is, and nothing is solved, because a question adds no unknown to a movement. What makes moments of its own, such as a group, a cycle or a relation with exclusions, is refused with the reason, since no clock was set for it.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: reviewed and applied. The first question triggers `resolveStatement.prepare(staging)`. An unused reader builds no staging context. `recall` constructs the set of derived edges only if requested.
- Direct calculation: reviewed and applied. Reconstructs staging symbol, moment, and duration indices once and resolves each statement directly with zero pose solving or simulation.
- Solving: reviewed and not applicable. Zero solves or simulations run inside `prepare` or its returned resolver.
- Decomposition: reviewed and applied. Separates one-time staging-context reconstruction (`resolveStatement.prepare`) from isolated per-question resolution (`readAgainst` + `readMended`) while detaching `base.order` so temporary question moments never leak across calls.
- Bounds: reviewed and not applicable. Exact structural resolution against existing staging moments.
- Simplification: reviewed and applied. Exposing lazy `prepare(staging)` eliminates per-question `createReading`/`listStatements`/`recall`/`recallParts` rebuilds across multi-question series, and `src/internal/staging-reading/resolveStatement.ts` replaced `flatMap` spreads in `recall(...)` with a lazy `Set` for derived edges.
- Approximation: reviewed and not applicable. Exact structural resolution.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The reader shares one staging context across questions. Each question uses a separate order and findings list. The reader retains no global state and the lookup requires no playback solve.

- satisfied: true

# src/services/AutoMovieKinematicsStatementResolving.ts#AutoMovieKinematicsStatementResolving.resolve

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Resolves one standalone `IAutoMovieStagingStatement` against an already-read `IAutoMovieResolvedStaging` without mutating or recompiling the staging (`src/internal/staging-reading/resolveStatement.ts`), explicitly documenting that one-off `resolve` rebuilds the staging context and directing repeated callers to `AutoMovieKinematicsStatementResolving.prepare`. Contains no motion-, action-, character-, or rig-specific branches.

The input is a staging that was read and one statement that it does not hold. The result is that statement with the numbers of the bodies, moments and frames of the staging, or the findings that say why it has none. These numbers and the rules by which names, ranks and tables are read belong to the reading of a staging, which is a part of this package. The answer comes from the same readers as every statement of a staging, so it has no rule of its own. A question sets no clock and moves nothing, so there is no unknown to solve.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: reviewed and applied. Serves single-question one-off calls directly while directing repeated callers to lazy `AutoMovieKinematicsStatementResolving.prepare(staging)`.
- Direct calculation: reviewed and applied. Resolves statement names, frames, moments, and bounds directly with zero pose solving or simulation.
- Solving: reviewed and not applicable. Zero solves or simulations run inside `resolve`.
- Decomposition: reviewed and applied. Delegates directly to `resolveStatement.prepare(staging)(statement)`, separating staging-context reconstruction from single-statement resolution (`readAgainst` + `readMended`).
- Bounds: reviewed and not applicable. Exact structural resolution against existing staging moments.
- Simplification: reviewed and applied. Repeated-question callers use `AutoMovieKinematicsStatementResolving.prepare(staging)`, and `src/internal/staging-reading/resolveStatement.ts` replaced `flatMap` spreads in `recall(...)` with a lazy `Set` for derived edges.
- Approximation: reviewed and not applicable. Exact structural resolution.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The one-shot entry delegates to `resolveStatement.prepare`. Multi-question callers can keep the prepared reader. `recall` builds the set of cuts only on demand. No result survives a change of reading through a global cache.

- satisfied: true
