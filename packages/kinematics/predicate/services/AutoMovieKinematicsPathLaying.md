# src/services/AutoMovieKinematicsPathLaying.ts#AutoMovieKinematicsPathLaying.lay

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The result is decided by the declared points, rounding and surfaces of a path (declaration and scene). The call path has 493 declarations in 247 files of kinematics, physics and geometry. A scan of their identifiers for action, body-part and object words found only mechanism and geometry terms (joint kinds, lever arm, queue head, wheel axle, tree walk).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

Of the path laws only the spline fit, the joining of points and the free end cite a source with @reference (packages/kinematics/src/internal/path-laying/fitSpline.ts, joinPoints.ts, layFreeEnd.ts). The corners, routes, surface walks, heights and turns compute geometric results that the statement author did not match to a cited method or exact rule, and limits such as LEAST_SHARE = 0.02 (layFreeEnd.ts:192) and MOST_KNOTS = 4096 (fitTurns.ts:77) are commented with their meaning but not their origin. Repair: add @reference at each path law and state each origin.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#statelessness-least-work-and-findings

No module-level mutable state and no `node:`, `three`, `@automovie/human` or deep physics or geometry import was found in the call path.

Not proven: that only unaffected work is pruned, that each declaration fault costs its statement alone and that every dropped or unresolved part becomes a finding was not established for this call path, by reading or by a test that CI ran on this source. Repair: show each with the file and test.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Tests: `packages/kinematics/src/services/AutoMovieKinematicsPathLaying.test.ts` (27 cases), `packages/kinematics/src/services/AutoMovieKinematicsPathPlaying.test.ts` (19 cases). It reads no rig; the cases vary directions, sizes, surfaces, corners and mirrored turns; contradictions are told. Call path and tests are unchanged since d7d2963f66 at 89e1166bbc; its unit (engine) kinematics run passed 1,801 of 1,802, the one failure being an internal test of reportPairs.

- satisfied: true
