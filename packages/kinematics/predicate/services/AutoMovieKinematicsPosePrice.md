# src/services/AutoMovieKinematicsPosePrice.ts#AutoMovieKinematicsPosePrice.price

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The result is decided by the numbers of freedoms, rows and links of a problem. The call path has 3 declarations in 2 files of kinematics, physics and geometry. A scan of their identifiers for action, body-part and object words found only mechanism and geometry terms (joint kinds, lever arm, queue head, wheel axle, tree walk).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The operation count (`packages/kinematics/src/internal/least-work/pricePose.ts`) cites Featherstone (2008) for `O(links)` forward kinematics and Jacobian assembly (~400 flops per link) and Golub & Van Loan (2013) for normal-equation formation, Cholesky/LDL factorization (`m³ / 6`), and triangular solves via `@reference`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#statelessness-least-work-and-findings

No module-level mutable state and no `node:`, `three`, `@automovie/human` or deep physics or geometry import was found in the call path. It keeps nothing between calls, its results and findings follow the order of its inputs, and what it cannot use is told as a finding or refusal, as its own tests named in the promise section show.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Tests: `packages/kinematics/src/services/AutoMovieKinematicsPosePrice.test.ts` (2 cases). It reads no rig; the cases vary all three sizes without bound; it has no refusal. Call path and tests are unchanged since d7d2963f66 at 89e1166bbc; its unit (engine) kinematics run passed 1,801 of 1,802, the one failure being an internal test of reportPairs.

- satisfied: true
