# src/services/AutoMovieKinematicsKeyPassing.ts#AutoMovieKinematicsKeyPassing.rates

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The result is decided by the keys with their stated rates and seconds, and the speed and acceleration limits (declaration or rig). The call path has 262 declarations in 160 files of kinematics, physics and geometry. A scan of their identifiers for action, body-part and object words found only mechanism and geometry terms (joint kinds, lever arm, queue head, wheel axle, tree walk).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The rates use the timing kernel whose limits count as kept by a fixed share (packages/kinematics/src/internal/path-timing/DURATION_CLOSENESS.ts, 1e-4), not by the declared tolerance. Repair: derive the closeness from the tolerance of the staging.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#statelessness-least-work-and-findings

No module-level mutable state and no `node:`, `three`, `@automovie/human` or deep physics or geometry import was found in the call path. It keeps nothing between calls, its results and findings follow the order of its inputs, and what it cannot use is told as a finding or refusal, as its own tests named in the promise section show.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Tests: `packages/kinematics/src/internal/least-work/passKeys.test.ts` (4 cases). Varies limits, stated rates, value magnitudes (`1e-3`, `1`, `1e3`), and time scales (`0.05`, `1`, `50`) proving proportional rate invariance; verified passing via `--maxWorkers=1` Vitest.

- satisfied: true
