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

Tests: `packages/kinematics/src/services/AutoMovieKinematicsRigAskingDivide.test.ts` (1 case). Verifies `divide` across unrelated multi-hinge and multi-slide rigs at multiple scales (`1e-2`, `1`, `1e2`), covering stated shares, comfort-optimal water-filling, equal fallback, and over-range totals; verified passing via `--maxWorkers=1` Vitest.

- satisfied: true
