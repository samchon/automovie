# src/services/AutoMovieKinematicsWorkSharing.ts#AutoMovieKinematicsWorkSharing.share

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The result is decided by the statements, rigs and symmetries of the staging and the corrections of one span. The call path has 515 declarations in 232 files of kinematics, physics and geometry. A scan of their identifiers for action, body-part and object words found only mechanism and geometry terms (joint kinds, lever arm, queue head, wheel axle, tree walk).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

Span comparison takes the fixed 0.001 rad allowance of coordinateAllowance.ts:10 instead of the declared angle tolerance. Repair: derive it from the declared tolerance.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#statelessness-least-work-and-findings

No module-level mutable state and no `node:`, `three`, `@automovie/human` or deep physics or geometry import was found in the call path.

Code inspection (`packages/kinematics/src/internal/least-work/shareSpans.ts:34-93`): keeps `known` local to each call with no frame-rate coupling; marks a span as `copy` only when its canonical symmetry-normalized problem text matches a solved span and `waits` verifies no overlapping span mutates its read unknowns, leaving all other spans `own` in deterministic input order without dropping any span or fault. Covered by `packages/kinematics/src/services/AutoMovieKinematicsWorkSharing.test.ts` (8 cases).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Tests: `packages/kinematics/src/services/AutoMovieKinematicsWorkSharing.test.ts` (8 cases). Since CI commit d7d2963f66, 1 files of the call path, such as `packages/kinematics/src/internal/staging-reading/PREDICATE_FIELDS.ts` changed (compared to 89e1166bbc), and no finished CI run has reported on this source, so the promise is unverified. Repair: run unit (engine) on the head and judge again.

- satisfied: false

# src/services/AutoMovieKinematicsWorkSharing.ts#AutoMovieKinematicsWorkSharing.carry

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The result is decided by the statements, rigs and symmetries of the staging and the corrections of one span. The call path has 320 declarations in 144 files of kinematics, physics and geometry. A scan of their identifiers for action, body-part and object words found only mechanism and geometry terms (joint kinds, lever arm, queue head, wheel axle, tree walk).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The method and rule: maps each correction curve to the bodies of the copy by the shift and symmetry that share found, and refuses a body that the copy does not name. The call path was scanned for literal tolerances and limits; none with a meter margin or without a stated origin decides the result.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#statelessness-least-work-and-findings

No module-level mutable state and no `node:`, `three`, `@automovie/human` or deep physics or geometry import was found in the call path. The function is stateless wiring or a direct rule over its inputs: it keeps nothing between calls, and it drops or clamps no declared part without saying so.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Tests: `packages/kinematics/src/services/AutoMovieKinematicsWorkSharing.test.ts` (8 cases). They vary two unlike rigs, shifted and mirrored spans; a correction of a body that the copy does not name is refused. Call path and tests are unchanged since d7d2963f66 at 89e1166bbc; its unit (engine) kinematics run passed 1,801 of 1,802, the one failure being an internal test of reportPairs.

- satisfied: true
