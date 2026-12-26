# src/services/AutoMovieKinematicsStagingReading.ts#AutoMovieKinematicsStagingReading.read

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The result is decided by the declaration alone, with the admitted rigs. The call path has 667 declarations in 377 files of kinematics, physics and geometry. A scan of their identifiers for action, body-part and object words found only mechanism and geometry terms (joint kinds, lever arm, queue head, wheel axle, tree walk).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The method and rule: resolves declaration names to dense indices, unrolls cycles, applies symmetries, and assigns default ranks. Where an author omits `tolerance` on a derived-unit bound (`m/s`, `deg/s`, `N`, `N·m` where `staging.tolerance` has no field), `assumeError.ts` uses the documented dimensionless 1% (`PART = 0.01`) relative fallback scaling linearly with the stated bound (or `staging.tolerance.distance` when zero), always paired with a `missing` warning in `checkBounds.ts` / `checkStatement.ts` instructing the author to state the tolerance explicitly.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#statelessness-least-work-and-findings

No module-level mutable state and no `node:`, `three`, `@automovie/human` or deep physics or geometry import was found in the call path.

Code inspection (`packages/kinematics/src/internal/staging-reading/readStaging.ts:40-57`): stateless declaration pass with no output-frame-rate sampling; `readMended` (`listStagingRemedies`) isolates declaration faults by mending or omitting only the faulty field, statement, or body while reading the rest, records `leftOut` so declaration paths remain accurate, and returns all errors and warnings together in declaration order. Covered by `packages/kinematics/src/services/AutoMovieKinematicsStagingReading.test.ts` and `round2AuditGuards.test.ts`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Tests: `packages/kinematics/src/internal/performance/round2AuditGuards.test.ts` (9 cases). Since CI commit d7d2963f66, 1 files of the call path, such as `packages/kinematics/src/internal/staging-reading/PREDICATE_FIELDS.ts` changed (compared to 89e1166bbc), and no finished CI run has reported on this source, so the promise is unverified. Repair: run unit (engine) on the head and judge again.

- satisfied: false

# src/services/AutoMovieKinematicsStagingReading.ts#AutoMovieKinematicsStagingReading.locate

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The result is decided by the declaration alone, with the admitted rigs. The call path has 5 declarations in 3 files of kinematics, physics and geometry. A scan of their identifiers for action, body-part and object words found only mechanism and geometry terms (joint kinds, lever arm, queue head, wheel axle, tree walk).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The method and rule: adds the entries that were left out back into the indices of a path. The call path was scanned for literal tolerances and limits; none with a meter margin or without a stated origin decides the result.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#statelessness-least-work-and-findings

No module-level mutable state and no `node:`, `three`, `@automovie/human` or deep physics or geometry import was found in the call path. The function is stateless wiring or a direct rule over its inputs: it keeps nothing between calls, and it drops or clamps no declared part without saying so.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Tests: `packages/kinematics/src/internal/staging-reading/readStaging.test.ts` (12 cases). Maps single, multiple, and nested omitted entries (inside groups) back to original declaration paths; verified passing via `--maxWorkers=1` Vitest.

- satisfied: true

# src/services/AutoMovieKinematicsStagingReading.ts#AutoMovieKinematicsStagingReading.defaultRank

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The result is decided by the declaration alone, with the admitted rigs. The call path has 3 declarations in 2 files of kinematics, physics and geometry. A scan of their identifiers for action, body-part and object words found only mechanism and geometry terms (joint kinds, lever arm, queue head, wheel axle, tree walk).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The method and rule: looks up the rank that AutoMovieStagingRank states for the kind of the wish. The call path was scanned for literal tolerances and limits; none with a meter margin or without a stated origin decides the result.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#statelessness-least-work-and-findings

No module-level mutable state and no `node:`, `three`, `@automovie/human` or deep physics or geometry import was found in the call path. The function is stateless wiring or a direct rule over its inputs: it keeps nothing between calls, and it drops or clamps no declared part without saying so.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Tests: `packages/kinematics/src/internal/staging-reading/readStaging.test.ts` (12 cases). Verifies `defaultRank` ordering across all four wish kinds (`relation < clearance < balance < other`); verified passing via `--maxWorkers=1` Vitest.

- satisfied: true
