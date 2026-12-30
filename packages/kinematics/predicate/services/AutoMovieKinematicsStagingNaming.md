# src/services/AutoMovieKinematicsStagingNaming.ts#AutoMovieKinematicsStagingNaming.bodiesOfRequest

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Returns the unique sorted body numbers (`Int32Array`) that either move as members of or lead a loose-simulation request (`src/internal/loose-running/bodiesOfRequest.ts`). Contains no motion-, action-, character-, or rig-specific branches. `src/services/AutoMovieKinematicsStagingNaming.test.ts` tests `bodiesOfRequest` across `PERSON_LIFTS_STAGING` and `EXCAVATOR_DIGS_STAGING` (previously passed `4/4`, with 935/935 files and 6,391/6,391 tests passing across Kinematics).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: reviewed and applied. Visits only `request.members` and `request.leaders`.
- Direct calculation: reviewed and applied. Deduplicates and sorts body numbers directly in one pass with zero solving or simulation.
- Solving: reviewed and not applicable. Zero solves or simulations run.
- Decomposition: reviewed and applied. Standalone helper shared across loose-running passes.
- Bounds: reviewed and not applicable. Exact set union and integer sort.
- Simplification: reviewed and applied. `src/internal/loose-running/bodiesOfRequest.ts` populates a `Set<number>(leaders)` in one plain loop over `members` and returns `Int32Array.from(bodies).sort()` without intermediate spread arrays (`AutoMovieKinematicsStagingNaming.test.ts` previously passed `4/4`).
- Approximation: reviewed and not applicable. Exact integer set union.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless utility with no global caches or `WeakMap`, requiring zero preparation and zero playback solves (`AutoMovieKinematicsStagingNaming.test.ts` previously passed `4/4`, with 935/935 files and 6,391/6,391 tests passing across Kinematics).

- satisfied: true

# src/services/AutoMovieKinematicsStagingNaming.ts#AutoMovieKinematicsStagingNaming.bodiesOfStatement

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Returns unique rising body numbers whose movement decides what a resolved statement measures, including bodies referenced transitively via `asked.statements` (`src/internal/staging-opening/bodiesOfStatement.ts`). Contains no motion-, action-, character-, or rig-specific branches. Delegates frame body extraction to `bodiesOfFrame`; `src/services/AutoMovieKinematicsStagingNaming.test.ts` verifies ordering on `createDrive` (`a relation names the cart and its crate in body order even with the crate first`), `PERSON_LIFTS_STAGING`, and `EXCAVATOR_DIGS_STAGING` (previously passed `4/4`, with 935/935 files and 6,391/6,391 tests passing across Kinematics).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: reviewed and applied. Inspects only `asked` and statements directly named in `asked.statements`.
- Direct calculation: reviewed and applied. Collects body indices into a `Set` and sorts numerically with zero solving or simulation.
- Solving: reviewed and not applicable. Zero solves or simulations run.
- Decomposition: reviewed and applied. Reuses `bodiesOfFrame` without duplicating frame traversal.
- Bounds: reviewed and not applicable. Exact body-index collection.
- Simplification: reviewed and applied. `src/internal/staging-opening/bodiesOfStatement.ts` iterates directly from `i = -1` over `asked` and `asked.statements` with nested plain loops over `frames`, avoiding `[asked, ...Array.from(...)]` and `frames.flatMap` spreads (`AutoMovieKinematicsStagingNaming.test.ts` previously passed `4/4`).
- Approximation: reviewed and not applicable. Exact set union.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Reuses `bodiesOfFrame` directly with no global caches or `WeakMap`, requiring zero preparation and zero playback solves (`AutoMovieKinematicsStagingNaming.test.ts` previously passed `4/4`, with 935/935 files and 6,391/6,391 tests passing across Kinematics).

- satisfied: true

# src/services/AutoMovieKinematicsStagingNaming.ts#AutoMovieKinematicsStagingNaming.cycleAt

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Looks up the authored `IAutoMovieStagingCycle` at a statement address inside a declared statement tree, returning `null` if another statement type or nothing stands there (`src/internal/staging-opening/declaredCycle.ts` -> `findDeclaration`). Contains no motion-, action-, character-, or rig-specific branches. `src/services/AutoMovieKinematicsStagingNaming.test.ts` tests cycles inside `choice` and `group` containers (`stageSixLegged`) as well as non-cycle and missing addresses. In earlier testing, the full `AutoMovieKinematicsStagingNaming.test.ts` suite passed (overall 934/935 Kinematics test files, 6,380/6,381 tests, 0 skipped, with `AutoMovieKinematicsMotionAddition.test.ts:193` as the only failure).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: reviewed and applied. Walks only along the path segments of `address` via `findDeclaration`.
- Direct calculation: reviewed and applied. Direct tree lookup with zero solving or simulation.
- Solving: reviewed and not applicable. Zero solves or simulations run.
- Decomposition: reviewed and applied. Delegates declaration path traversal to `findDeclaration`.
- Bounds: reviewed and not applicable. Exact path lookup.
- Simplification: reviewed and applied. Thin two-line wrapper over `findDeclaration`.
- Approximation: reviewed and not applicable. Exact lookup.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Reuses `findDeclaration` directly with no global caches or `WeakMap`, requiring zero preparation and zero playback solves. In earlier testing, the full `AutoMovieKinematicsStagingNaming.test.ts` suite passed (overall 934/935 files, 6,380/6,381 tests, with `AutoMovieKinematicsMotionAddition.test.ts:193` as the only failure).

- satisfied: true

# src/services/AutoMovieKinematicsStagingNaming.ts#AutoMovieKinematicsStagingNaming.nameAddress

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Serializes an `IAutoMovieStagingAddress | null` into a canonical string key (`JSON.stringify(address === null ? null : [address.path, address.passes])`) so occurrences match across readings (`src/internal/staging-reading/addressKey.ts`). Contains no motion-, action-, character-, or rig-specific branches. Tested across `PERSON_LIFTS_STAGING`, `EXCAVATOR_DIGS_STAGING`, and `null` in `src/services/AutoMovieKinematicsStagingNaming.test.ts`. In earlier testing, the full `AutoMovieKinematicsStagingNaming.test.ts` suite passed (overall 934/935 files, 6,380/6,381 tests, with `AutoMovieKinematicsMotionAddition.test.ts:193` as the only failure).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: reviewed and applied. Constant-time serialization proportional to `address.path.length + address.passes.length`.
- Direct calculation: reviewed and applied. Direct canonical string encoding with zero solving or simulation.
- Solving: reviewed and not applicable. Zero solves or simulations run.
- Decomposition: reviewed and applied. Single canonical address-key owner shared across staging passes.
- Bounds: reviewed and not applicable. Exact bijection on `(path, passes)`.
- Simplification: reviewed and applied. `src/internal/staging-reading/addressKey.ts` returns `"null"` directly without invoking `JSON.stringify(null)` when `address === null` (`AutoMovieKinematicsStagingNaming.test.ts` asserts `nameAddress(null) === "null"` and edit/restore parity on concrete addresses, previously passed `85/85`).
- Approximation: reviewed and not applicable. Exact key serialization.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Shared canonical address-key helper with no global caches or `WeakMap`, requiring zero preparation and zero playback solves. In earlier testing, the full `AutoMovieKinematicsStagingNaming.test.ts` suite passed (overall 934/935 files, 6,380/6,381 tests, with `AutoMovieKinematicsMotionAddition.test.ts:193` as the only failure).

- satisfied: true

# src/services/AutoMovieKinematicsStagingNaming.ts#AutoMovieKinematicsStagingNaming.nameDurations

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Assigns stable reading-independent string keys to every declared duration in `staging.durations` from its statement address, limit, moment keys, and per-key occurrence count (`src/internal/staging-opening/durationKeys.ts`). Contains no motion-, action-, character-, or rig-specific branches. Tested across `PERSON_LIFTS_STAGING`, `EXCAVATOR_DIGS_STAGING`, and offset/share stagings in `src/services/AutoMovieKinematicsStagingNaming.test.ts`. In earlier testing, the full `AutoMovieKinematicsStagingNaming.test.ts` suite passed (overall 934/935 files, 6,380/6,381 tests, with `AutoMovieKinematicsMotionAddition.test.ts:193` as the only failure).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: reviewed and applied. Visits each duration once in a single linear pass using caller-supplied `moments` keys.
- Direct calculation: reviewed and applied. Direct string key formatting and `Map` counting with zero solving or simulation.
- Solving: reviewed and not applicable. Zero solves or simulations run.
- Decomposition: reviewed and applied. Accepts precomputed `moments` keys from `nameMoments` instead of recomputing moment keys.
- Bounds: reviewed and not applicable. Exact deterministic key generation.
- Simplification: reviewed and applied. Linear pass reusing `addressKey` and `moments` array.
- Approximation: reviewed and not applicable. Exact canonical naming.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Reuses `moments` from `nameMoments` and `addressKey` with no global caches or `WeakMap`, requiring zero playback solves. In earlier testing, the full `AutoMovieKinematicsStagingNaming.test.ts` suite passed (overall 934/935 files, 6,380/6,381 tests, with `AutoMovieKinematicsMotionAddition.test.ts:193` as the only failure).

- satisfied: true

# src/services/AutoMovieKinematicsStagingNaming.ts#AutoMovieKinematicsStagingNaming.nameLoose

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Builds a deterministic reading-independent string key identifying the moving loose parts in a request from `(body.id, part.loose)` pairs (`src/internal/loose-running/looseKey.ts`). Contains no motion-, action-, character-, or rig-specific branches. Tested for member-order invariance across `PERSON_LIFTS_STAGING` and `EXCAVATOR_DIGS_STAGING` in `src/services/AutoMovieKinematicsStagingNaming.test.ts` (previously passed `4/4`, with 935/935 files and 6,391/6,391 tests passing across Kinematics).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: reviewed and applied. Reads only `request.members` and the referenced `bodies[body].id`.
- Direct calculation: reviewed and applied. Direct injective length-prefixed encoding, deduplication, and code-unit sort with zero solving or simulation.
- Solving: reviewed and not applicable. Zero solves or simulations run.
- Decomposition: reviewed and applied. Standalone key helper independent of numeric body renumbering across readings.
- Bounds: reviewed and not applicable. Exact canonical key.
- Simplification: reviewed and applied. `src/internal/loose-running/looseKey.ts` encodes unique `(body.id, loose)` entries using injective length-prefixed strings (`${id.length}:${id}:${loose}` joined as `${parts.length}|${part.length}:${part}`) with zero `JSON.stringify` calls and zero spread arrays (`AutoMovieKinematicsStagingNaming.test.ts` previously passed `4/4`).
- Approximation: reviewed and not applicable. Exact canonical key.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless naming helper with no global caches or `WeakMap`, requiring zero preparation and zero playback solves (`AutoMovieKinematicsStagingNaming.test.ts` previously passed `4/4`).

- satisfied: true

# src/services/AutoMovieKinematicsStagingNaming.ts#AutoMovieKinematicsStagingNaming.nameMoments

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Assigns stable reading-independent string keys to every moment of a resolved staging (including offset and share moments anchored to earlier moments) via `src/internal/staging-opening/momentKeys.ts` -> `prepareMomentKey`. Contains no motion-, action-, character-, or rig-specific branches. Tested for uniqueness and cross-reading stability (`few` vs `more`, `PERSON_LIFTS_STAGING`, `EXCAVATOR_DIGS_STAGING`) in `src/services/AutoMovieKinematicsStagingNaming.test.ts`. In earlier testing, the full `AutoMovieKinematicsStagingNaming.test.ts` suite passed (overall 934/935 files, 6,380/6,381 tests, with `AutoMovieKinematicsMotionAddition.test.ts:193` as the only failure).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: reviewed and applied. Prepares `prepareMomentKey(staging)` once and memoizes moment keys across DAG dependencies while mapping `staging.moments`.
- Direct calculation: reviewed and applied. Direct memoized key formatting over the staging's moment dependency DAG with zero solving or simulation.
- Solving: reviewed and not applicable. Zero solves or simulations run.
- Decomposition: reviewed and applied. Separates per-staging moment-key preparation (`prepareMomentKey`) from array materialization (`momentKeys`).
- Bounds: reviewed and not applicable. Exact deterministic key generation.
- Simplification: reviewed and applied. Reuses `prepareMomentKey` memoization across all moments in one pass.
- Approximation: reviewed and not applicable. Exact canonical naming.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Reuses `prepareMomentKey` locally per call with no global caches or `WeakMap`, requiring zero playback solves. In earlier testing, the full `AutoMovieKinematicsStagingNaming.test.ts` suite passed (overall 934/935 files, 6,380/6,381 tests, with `AutoMovieKinematicsMotionAddition.test.ts:193` as the only failure).

- satisfied: true
