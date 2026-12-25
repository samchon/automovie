# src/services/AutoMovieKinematicsNumberWriting.ts#AutoMovieKinematicsNumberWriting.write

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The result is decided by a number with its keys (declaration), the seconds of the moments and the interval. The call path has 24 declarations in 18 files of kinematics, physics and geometry. A scan of their identifiers for action, body-part and object words found only mechanism and geometry terms (joint kinds, lever arm, queue head, wheel axle, tree walk).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The shape-preserving monotone cubic Hermite interpolation (`packages/kinematics/src/internal/motion-addition/curveOfKeys.ts`) cites Fritsch & Carlson (1980) via `@reference`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#statelessness-least-work-and-findings

No module-level mutable state and no `node:`, `three`, `@automovie/human` or deep physics or geometry import was found in the call path. It keeps nothing between calls, its results and findings follow the order of its inputs, and what it cannot use is told as a finding or refusal, as its own tests named in the promise section show.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Tests: `packages/kinematics/src/services/AutoMovieKinematicsNumberWriting.test.ts` (5 cases). Verifies monotone shape-preserving interpolation, stated rates, and key holding across value magnitudes (`1e-3`, `1`, `1e4`) and time scales (`1e-2`, `1`, `1e3`); verified passing via `--maxWorkers=1` Vitest.

- satisfied: true
