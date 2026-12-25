# src/services/AutoMovieKinematicsMotionFolding.ts#AutoMovieKinematicsMotionFolding.fold

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The result is decided by the base curves and the corrections of one movement. The call path has 98 declarations in 30 files of kinematics, physics and geometry. A scan of their identifiers for action, body-part and object words found only mechanism and geometry terms (joint kinds, lever arm, queue head, wheel axle, tree walk).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call path writes 2 literal tolerance or limit lines with no comment that states origin, unit or scale, such as `packages/kinematics/src/internal/least-work/foldMotion.ts:140`, `packages/kinematics/src/internal/least-work/foldMotion.ts:141`. Repair: derive each from the declared tolerance or state its origin where it is written.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#statelessness-least-work-and-findings

No module-level mutable state and no `node:`, `three`, `@automovie/human` or deep physics or geometry import was found in the call path.

Not proven: that only unaffected work is pruned, that each declaration fault costs its statement alone and that every dropped or unresolved part becomes a finding was not established for this call path, by reading or by a test that CI ran on this source. Repair: show each with the file and test.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Tests: `packages/kinematics/src/services/AutoMovieKinematicsMotionFolding.test.ts` (7 cases), `packages/kinematics/src/services/AutoMovieKinematicsSurfaceRolling.test.ts` (24 cases). They vary three unlike rigs, overlapping and opposite corrections; frames that conflict are refused. Call path and tests are unchanged since d7d2963f66 at 89e1166bbc; its unit (engine) kinematics run passed 1,801 of 1,802, the one failure being an internal test of reportPairs.

- satisfied: true
