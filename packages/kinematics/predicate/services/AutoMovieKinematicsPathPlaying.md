# src/services/AutoMovieKinematicsPathPlaying.ts#AutoMovieKinematicsPathPlaying.play

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The result is decided by a laid way, its timing and the frame axes that the declaration states. The call path has 347 declarations in 147 files of kinematics, physics and geometry. A scan of their identifiers for action, body-part and object words found only mechanism and geometry terms (joint kinds, lever arm, queue head, wheel axle, tree walk).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The cubic knot-crossing root search (`packages/kinematics/src/internal/path-playing/listWaySpans.ts`) cites Burden & Faires (2011) via `@reference` and states the origin, unit, and scale of its `1e-15` relative duration bisection tolerance (~4.5 binary64 ULPs scaled by curve duration).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#statelessness-least-work-and-findings

No module-level mutable state and no `node:`, `three`, `@automovie/human` or deep physics or geometry import was found in the call path. It keeps nothing between calls, its results and findings follow the order of its inputs, and what it cannot use is told as a finding or refusal, as its own tests named in the promise section show.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Tests: `packages/kinematics/src/services/AutoMovieKinematicsPathPlaying.test.ts` (19 cases). They vary lengths a thousand times smaller and larger, turns, leans and speeds to 60 m/s; a missing tolerance and a progress past the end are told. Call path and tests are unchanged since d7d2963f66 at 89e1166bbc; its unit (engine) kinematics run passed 1,801 of 1,802, the one failure being an internal test of reportPairs.

- satisfied: true
