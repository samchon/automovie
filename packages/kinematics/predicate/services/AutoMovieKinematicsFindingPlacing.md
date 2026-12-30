# src/services/AutoMovieKinematicsFindingPlacing.ts#AutoMovieKinematicsFindingPlacing.distinct

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Deduplicates staging findings while preserving first-seen order (`src/internal/finding-placing/distinctFindings.ts`). General across all finding producers, severities, kinds, and paths (`src/services/AutoMovieKinematicsFindingPlacing.test.ts`) with no motion- or rig-specific branches. Delegates full-object tie-break digests to `AutoMovieGeometryPlainContentOperations.digestPlainContent` and runs zero solves. In earlier testing of `distinctFindings.ts`, the full `AutoMovieKinematicsFindingPlacing.test.ts` suite passed (overall 934/935 Kinematics test files, 6,380/6,381 tests, 0 skipped, with `AutoMovieKinematicsMotionAddition.test.ts:193` as the only failure).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: reviewed and applied. Short-circuits `findings.length <= 1` by identity without allocating a `Map`, and computes full `digestPlainContent` only when two non-identical finding objects collide on `(producer, severity, kind, segments, reason)` (`placeKey`); unique findings incur zero digest calls (`AutoMovieKinematicsFindingPlacing.test.ts` asserts `distinct(single) === single`, `distinct(empty) === empty`, and `fixReads === 0` for distinct `placeKey` inputs, previously passed `85/85`).
- Direct calculation: reviewed and applied. Single linear pass over `findings` using a `Map<string, StagedFinding | Set<string>>` and injective length-prefixed `placeKey`.
- Solving: reviewed and not applicable. Pure deduplication with no solver or simulation.
- Decomposition: reviewed and applied. Two-tier key check separates cheap scalar/segment identity (`placeKey`) from deep value/expected/fix comparison (`digestPlainContent`).
- Bounds: reviewed and not applicable. Single O(n) pass bounded by `findings.length`.
- Simplification: reviewed and applied. Fast-paths `findings.length <= 1`, checks object reference equality (`prior === finding`) before hashing, and upgrades a `Map` slot to a `Set<string>` only on `placeKey` collision (colliding `placeKey` with different `fix` preserved while identical duplicate dropped in `AutoMovieKinematicsFindingPlacing.test.ts`, previously passed `85/85`).
- Approximation: reviewed and not applicable. Exact structural deduplication.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless per call with no module-level cache or `WeakMap`; preserves exact declared/first-seen finding order and returns `length <= 1` arrays unchanged by identity. `src/services/AutoMovieKinematicsFindingPlacing.test.ts` (previously passed `85/85`) verifies empty/single identity, `fixReads === 0` on distinct `placeKey` inputs, and full `digestPlainContent` tie-breaking on colliding `placeKey` payloads, requiring zero preparation and zero playback solves.

- satisfied: true

# src/services/AutoMovieKinematicsFindingPlacing.ts#AutoMovieKinematicsFindingPlacing.locate

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Rewrites resolved statement indices (`["statements", number, ...]`) in a service result's errors and warnings back to declaration paths inside nested groups, cycles, and choices (`src/internal/finding-placing/locateFindings.ts`). General across all services and statement types (`locateStatement and locate map resolved statement indices back to nested declaration paths` in `src/services/AutoMovieKinematicsFindingPlacing.test.ts`, previously passed `8/8`) with zero solves.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: reviewed and applied. `src/internal/finding-placing/locateFindings.ts` returns `answer` unchanged by identity when `answer.success && !answer.warnings?.length`, leaves non-statement findings (`segments[0] !== "statements"`) unchanged by identity with zero `locateStatement` calls, and skips `warnings` mapping when `answer.warnings === undefined` (`AutoMovieKinematicsFindingPlacing.test.ts` asserts `lookups === 1` across repeated findings, clean identity return, and non-statement finding passthrough, previously passed `8/8`).
- Direct calculation: reviewed and applied. Maps each error and warning directly through `locateStatement`.
- Solving: reviewed and not applicable. No solver or simulation runs.
- Decomposition: reviewed and applied. Delegates declaration path lookup to `locateStatement`.
- Bounds: reviewed and not applicable. Linear in finding count times statement-tree depth.
- Simplification: reviewed and applied. Fast-paths warningless success by identity and caches `locateStatement(staging.statements, statement.address)` per resolved statement in a lazy call-local `paths` `Map` (`lookups === 1` for paired error and warning on the same statement in `AutoMovieKinematicsFindingPlacing.test.ts`, previously passed `8/8`).
- Approximation: reviewed and not applicable. Exact path mapping.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Reuses `locateStatement` with call-local memoization (`paths`) and identity fast paths for clean results and non-statement findings, with no global cache or `WeakMap`, requiring zero preparation and zero playback solves. `src/services/AutoMovieKinematicsFindingPlacing.test.ts` (previously passed `8/8`) verifies `lookups === 1` across repeated findings on one statement, identity passthrough on clean and non-statement findings, and edit/restore parity.

- satisfied: true

# src/services/AutoMovieKinematicsFindingPlacing.ts#AutoMovieKinematicsFindingPlacing.locateStatement

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Resolves a `IAutoMovieStagingAddress` (path through groups, cycles, and choices) to its declaration segment array inside `staging.statements` (`src/internal/finding-placing/locateStatement.ts`, `findDeclaration.ts`). General across all statement kinds and cycle passes (`locateStatement and locate map resolved statement indices back to nested declaration paths` in `src/services/AutoMovieKinematicsFindingPlacing.test.ts`) with zero solves. In earlier testing of `locateStatement.ts`, the full `AutoMovieKinematicsFindingPlacing.test.ts` suite passed (overall 934/935 files, 6,380/6,381 tests, with `AutoMovieKinematicsMotionAddition.test.ts:193` as the only failure).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: reviewed and applied. Walks only the path segments in `address.path` without inspecting unrelated subtrees.
- Direct calculation: reviewed and applied. Direct wrapper returning `findDeclaration(statements, address).at`.
- Solving: reviewed and not applicable. Pure AST address lookup.
- Decomposition: reviewed and applied. Delegates declaration search to `findDeclaration`.
- Bounds: reviewed and not applicable. Bounded by `address.path.length` and sibling counts at each nesting level.
- Simplification: reviewed and applied. Single-line delegation to `findDeclaration`. Adding a separate prepared address index on public `locateStatement` was reviewed and rejected because `locateFindings` (`AutoMovieKinematicsFindingPlacing.locate`) already memoizes `locateStatement` per resolved statement in a call-local `paths` `Map` (`lookups === 1` verified in `AutoMovieKinematicsFindingPlacing.test.ts`, previously passed `8/8`), and monorepo callers invoke `locateStatement` only on sparse diagnostic or decision-boundary paths.
- Approximation: reviewed and not applicable. Exact path lookup.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless lookup delegating directly to `findDeclaration` (shared with `locateFindings` and `declaredCycle`) with no global cache or `WeakMap`, requiring zero preparation and zero playback solves. `src/services/AutoMovieKinematicsFindingPlacing.test.ts` (previously passed `85/85`) verifies group/cycle/choice paths, repeated cycle passes `[0, 1]`, and unresolvable addresses stopping cleanly at the last matched prefix.

- satisfied: true

# src/services/AutoMovieKinematicsFindingPlacing.ts#AutoMovieKinematicsFindingPlacing.read

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Collects all errors (when `!answer.success`) and warnings from any `IAutoMovieStagingResult` in order (`src/internal/finding-placing/findingsOf.ts`). General across every kinematics service result (`write builds a staging finding, read gathers errors and warnings, and distinct keeps first order` in `src/services/AutoMovieKinematicsFindingPlacing.test.ts`, previously passed `32/32` and `85/85`), with zero solves.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: reviewed and applied. Returns shared frozen `NONE` immediately on clean warningless success (`answer.success && !answer.warnings?.length`) and reads only `answer.errors` (when failed) and `answer.warnings` (`AutoMovieKinematicsFindingPlacing.test.ts:66-68` verifies frozen `NONE` identity across clean results, previously passed `32/32` and `85/85`).
- Direct calculation: reviewed and applied. Single spread concatenation in O(errors + warnings).
- Solving: reviewed and not applicable. Pure projection helper.
- Decomposition: reviewed and applied. Single shared helper used across kinematics services.
- Bounds: reviewed and not applicable. Bounded by finding count.
- Simplification: reviewed and applied. `src/internal/finding-placing/findingsOf.ts` returns shared frozen `NONE` on clean warningless success without allocating transient arrays.
- Approximation: reviewed and not applicable. Exact collection helper.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless helper with shared frozen `NONE` fast path and no global cache or `WeakMap`, shared by internal and public callers (`AutoMovieKinematicsFindingPlacing.test.ts:66-69` previously passed `32/32` and `85/85`), requiring zero preparation and zero playback solves.

- satisfied: true

# src/services/AutoMovieKinematicsFindingPlacing.ts#AutoMovieKinematicsFindingPlacing.write

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Constructs a normalized compiler-domain staging finding (`domain: "compiler"`, default `severity: "error"`, default `producer: "AutoMovieKinematicsFindingPlacing.write"`) from caller-supplied fields (`src/internal/finding-placing/stagingFinding.ts`, updated to remove prior hardcoded compiler producer coupling). General across all finding kinds and staging paths (`src/services/AutoMovieKinematicsFindingPlacing.test.ts:59` asserts `first.producer === "AutoMovieKinematicsFindingPlacing.write"`, previously passed `32/32` and `85/85`), with zero solves.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: reviewed and applied. Performs zero extra work beyond constructing one finding record.
- Direct calculation: reviewed and applied. Single O(1) object literal with spread.
- Solving: reviewed and not applicable. Pure record constructor.
- Decomposition: reviewed and applied. Centralizes default finding metadata in one Kinematics-owned factory (`producer: "AutoMovieKinematicsFindingPlacing.write"`).
- Bounds: reviewed and not applicable. Constant time.
- Simplification: reviewed and applied. Direct O(1) object literal construction (the implementation removed prior compiler producer string coupling; verified in `AutoMovieKinematicsFindingPlacing.test.ts:59`, `32/32` and `85/85`).
- Approximation: reviewed and not applicable. Exact record construction.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless factory with no global cache or `WeakMap` shared across Kinematics finding producers (`AutoMovieKinematicsFindingPlacing.test.ts` previously passed `32/32` and `85/85`), requiring zero preparation and zero playback solves.

- satisfied: true
