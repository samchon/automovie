# src/services/AutoMovieKinematicsReach.ts#AutoMovieKinematicsReach.bound

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The result is decided by two frames and the joint ranges of the rigs between them. The call path has 184 declarations in 58 files of kinematics, physics and geometry. A scan of their identifiers for action, body-part and object words found only mechanism and geometry terms (joint kinds, lever arm, queue head, wheel axle, tree walk).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The interval reach bounds (`boundChain.ts`, `boundLength.ts`, `boundPair.ts`) cite Moore, Kearfott & Cloud (2009), Boyd & Vandenberghe (2004), and Murray, Li & Sastry (1994) via `@reference`, and every widening constant states its origin and unit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#statelessness-least-work-and-findings

No module-level mutable state and no `node:`, `three`, `@automovie/human` or deep physics or geometry import was found in the call path. It keeps nothing between calls, its results and findings follow the order of its inputs, and what it cannot use is told as a finding or refusal, as its own tests named in the promise section show.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Tests: `packages/kinematics/src/services/AutoMovieKinematicsContactPlacing.test.ts` (15 cases), `packages/kinematics/src/services/AutoMovieKinematicsReach.test.ts` (8 cases). They vary four unlike rigs, hinges, balls, slides, both directions and lengths. Call path and tests are unchanged since d7d2963f66 at 89e1166bbc; its unit (engine) kinematics run passed 1,801 of 1,802, the one failure being an internal test of reportPairs.

- satisfied: true
