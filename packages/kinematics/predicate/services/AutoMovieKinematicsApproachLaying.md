# src/services/AutoMovieKinematicsApproachLaying.ts#AutoMovieKinematicsApproachLaying.lay

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The result is decided by the coordinates, their targets with seconds and speeds (declaration), their ranges (rig) and tolerances (staging). The call path has 252 declarations in 120 files of kinematics, physics and geometry. A scan of their identifiers for action, body-part and object words found only mechanism and geometry terms (joint kinds, lever arm, queue head, wheel axle, tree walk).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

Safeguarded Illinois modified regula falsi root finding (`packages/kinematics/src/internal/approach-laying/solveBracket.ts`) cites Dowell & Jarratt (1971) via `@reference` and documents the origin, unit, and scale of its `64 * Number.EPSILON` precision floor, `64`-iteration bisection bound, and `0.05` interior safeguard margin.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#statelessness-least-work-and-findings

No module-level mutable state and no `node:`, `three`, `@automovie/human` or deep physics or geometry import was found in the call path. It keeps nothing between calls, its results and findings follow the order of its inputs, and what it cannot use is told as a finding or refusal, as its own tests named in the promise section show.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Tests: `packages/kinematics/src/services/AutoMovieKinematicsApproachLaying.test.ts` (34 cases). They vary units, sizes (5 mm and 500 m give the same curve), axes of a place, early and late peaks, and the cases told as findings (lowered speed, contradicting seconds, a body without a pose). Call path and tests are unchanged since d7d2963f66 at 89e1166bbc; its unit (engine) kinematics run passed 1,801 of 1,802, the one failure being an internal test of reportPairs.

- satisfied: true
