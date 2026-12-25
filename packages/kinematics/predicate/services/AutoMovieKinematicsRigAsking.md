# src/services/AutoMovieKinematicsRigAsking.ts#AutoMovieKinematicsRigAsking.ask

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The result is decided by the relations that are asked and the joint ranges, couplings and solids of the rigs. The call path has 793 declarations in 479 files of kinematics, physics and geometry. A scan of their identifiers for action, body-part and object words found only mechanism and geometry terms (joint kinds, lever arm, queue head, wheel axle, tree walk).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The interval cover and box-exclusion proof (`measureCover.ts`, `emptyBox.ts`) cites Moore, Kearfott & Cloud (2009) and the damped Gauss-Newton loop closure (`closeLoops.ts`) cites Nocedal & Wright (2006) via `@reference`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#statelessness-least-work-and-findings

No module-level mutable state and no `node:`, `three`, `@automovie/human` or deep physics or geometry import was found in the call path.

Not proven: that only unaffected work is pruned, that each declaration fault costs its statement alone and that every dropped or unresolved part becomes a finding was not established for this call path, by reading or by a test that CI ran on this source. Repair: show each with the file and test.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Tests: `packages/kinematics/src/services/AutoMovieKinematicsRigAsking.test.ts` (35 cases). Since CI commit d7d2963f66, 1 files of the call path, such as `packages/physics/src/internal/clearance/readSurfaceDistance.ts` changed (compared to 89e1166bbc), and no finished CI run has reported on this source, so the promise is unverified. Repair: run unit (engine) on the head and judge again.

- satisfied: false

# src/services/AutoMovieKinematicsRigAsking.ts#AutoMovieKinematicsRigAsking.divide

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The result is decided by the relations that are asked and the joint ranges, couplings and solids of the rigs. The call path has 61 declarations in 13 files of kinematics, physics and geometry. A scan of their identifiers for action, body-part and object words found only mechanism and geometry terms (joint kinds, lever arm, queue head, wheel axle, tree walk).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The least-comfort coordinate division (`packages/kinematics/src/internal/least-work/divideByComfort.ts`) cites Boyd & Vandenberghe (2004), Ch. 5.5 (KKT equal-subgradient water-filling for separable piecewise-quadratic convex optimization) via `@reference`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#statelessness-least-work-and-findings

No module-level mutable state and no `node:`, `three`, `@automovie/human` or deep physics or geometry import was found in the call path.

A total that the ranges cannot take is pushed beyond them and no finding is returned by this function. Repair: return the excess as a finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

No kinematics test calls this function. No test calls it, in kinematics or elsewhere. Repair: test it through this service on unrelated rigs, sizes and orientations.

- satisfied: false
