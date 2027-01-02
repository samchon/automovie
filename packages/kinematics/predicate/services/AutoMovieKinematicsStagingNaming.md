# src/services/AutoMovieKinematicsStagingNaming.ts#AutoMovieKinematicsStagingNaming.nameAddress

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`nameAddress` delegates to `addressKey` (`src/internal/staging-reading/addressKey.ts`), serializing a staging address or `null` into a stable text key. It is a generic identity utility with no mass, gravity, equilibrium or simulation work.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: One address is encoded; no body/channel/physics work.
- Direct calculation: `addressKey` directly encodes path and pass identity.
- Solving: No solve or simulation.
- Decomposition: Address path/pass components are encoded independently.
- Bounds: No numeric tolerance or range.
- Simplification: Reuses the shared address encoder so readers agree on occurrence identity.
- Approximation: Exact string key.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`nameAddress` is stateless and shared by finding location and rereading callers to avoid duplicate address formats.

- satisfied: true

# src/services/AutoMovieKinematicsStagingNaming.ts#AutoMovieKinematicsStagingNaming.nameMoments

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`nameMoments` delegates to `momentKeys` (`src/internal/staging-opening/momentKeys.ts`), naming each declared moment by owner/side/offset/share dependencies. It is a generic moment identity utility with no mass, gravity, equilibrium or simulation work.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: One name per moment is generated from moments/durations; no physics work.
- Direct calculation: Names are composed directly from owner address, side and derived moment links.
- Solving: No solve or simulation.
- Decomposition: Each moment is named independently in moment order; derived offset/share moments reference their parent names.
- Bounds: Uses declared moment identities, not seconds; no tolerance.
- Simplification: Reuses the shared `momentKeys` implementation for all staging readers.
- Approximation: Exact structural naming.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`nameMoments` is stateless and its names are reused to match moments across readings without re-indexing declarations.

- satisfied: true

# src/services/AutoMovieKinematicsStagingNaming.ts#AutoMovieKinematicsStagingNaming.nameDurations

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`nameDurations` delegates to `durationKeys` (`src/internal/staging-opening/durationKeys.ts`), naming declared durations by asking statement, endpoints and kind. It is a generic identity utility with no dynamics calculation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: One name per duration from staging/moment names; no body/channel/physics work.
- Direct calculation: Composes duration names directly from endpoints and ask kind.
- Solving: No solve or simulation.
- Decomposition: Durations are named independently with a per-kind counter for duplicates.
- Bounds: Uses moment names/indices; no numeric tolerance.
- Simplification: Reuses `durationKeys` across readers.
- Approximation: Exact structural naming.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`nameDurations` is stateless and reuses caller-supplied `moments` names, avoiding duplicate identity logic.

- satisfied: true

# src/services/AutoMovieKinematicsStagingNaming.ts#AutoMovieKinematicsStagingNaming.nameLoose

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`nameLoose` delegates to `looseKey` (`src/internal/loose-running/looseKey.ts`), producing a stable key from a staging body list and request members. It is a generic request-identity utility with no mass/gravity/equilibrium/simulation calculation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: Encodes only request members once; no physics work.
- Direct calculation: Composes the key directly from sorted member identities.
- Solving: No solve or simulation.
- Decomposition: Member ids are sorted/canonicalized into one key.
- Bounds: No numeric tolerance.
- Simplification: Reuses the shared loose-key encoder.
- Approximation: Exact key.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`nameLoose` is stateless; its key is reused by touch/request matching without re-preparing member lists.

- satisfied: true

# src/services/AutoMovieKinematicsStagingNaming.ts#AutoMovieKinematicsStagingNaming.bodiesOfRequest

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`bodiesOfRequest` delegates to `bodiesOfRequestModule.bodiesOfRequest` (`src/internal/loose-running/bodiesOfRequest.ts`), collecting unique sorted bodies from members and leaders. It is a generic set utility with no dynamics calculation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: Scans request members/leaders once; no excluded work.
- Direct calculation: Unique sorted numbers are produced from the two lists.
- Solving: No solve or simulation.
- Decomposition: Members and leaders are independent sources combined into one set.
- Bounds: No tolerance.
- Simplification: Deduplication/sorting in one pass with shared helper.
- Approximation: Exact set result.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`bodiesOfRequest` is stateless and reused by order/loose-run callers so each computes the same body set.

- satisfied: true

# src/services/AutoMovieKinematicsStagingNaming.ts#AutoMovieKinematicsStagingNaming.bodiesOfStatement

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`bodiesOfStatement` delegates to `bodiesOfStatementModule.bodiesOfStatement` (`src/internal/staging-opening/bodiesOfStatement.ts`), finding unique sorted bodies whose movement decides a statement's measure, including named force relations. It is a generic read-set utility with no numeric mass/gravity/equilibrium/simulation calculation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: Follows only the asked statement's reads/bodies; no motion/physics computation.
- Direct calculation: Collects body numbers directly from frames/sets/read references.
- Solving: No solve or simulation.
- Decomposition: Statement frames, sets and named dependencies are traversed independently and unioned.
- Bounds: Missing statements contribute no bodies; no tolerance.
- Simplification: Uses shared read-resolution helpers and deduplicates in sorted order.
- Approximation: Exact dependency body set.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`bodiesOfStatement` is stateless and its result is reused by findings/demand callers; no cache is retained.

- satisfied: true

# src/services/AutoMovieKinematicsStagingNaming.ts#AutoMovieKinematicsStagingNaming.cycleAt

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`cycleAt` delegates to `declaredCycle` (`src/internal/staging-opening/declaredCycle.ts`), returning the declared cycle at an address or `null`. It is a generic address lookup with no dynamics work.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: Single address lookup in declarations; no body/physics work.
- Direct calculation: Traverses/matches declaration address directly.
- Solving: No solve or simulation.
- Decomposition: One address traversal per call.
- Bounds: No tolerance.
- Simplification: Reuses shared declaration lookup.
- Approximation: Exact structural match.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`cycleAt` is stateless and retains no cache.

- satisfied: true
