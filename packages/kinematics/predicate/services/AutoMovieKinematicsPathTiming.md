# src/services/AutoMovieKinematicsPathTiming.ts#AutoMovieKinematicsPathTiming.time

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The result is decided by the curve of a way, the pace, marks, rests and limits (declaration or rig) and the tolerance. The call path has 257 declarations in 158 files of kinematics, physics and geometry. A scan of their identifiers for action, body-part and object words found only mechanism and geometry terms (joint kinds, lever arm, queue head, wheel axle, tree walk).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

A passed limit counts as kept while 1e-4 more time would keep it (DURATION_CLOSENESS), lengths are missed by up to 5e-5 of a limit (LENGTH_CLOSENESS) and limits are taken lower by 2e-4 (softTracks.ts ROOM). These check tolerances are fixed shares, not derived from the declared tolerance. Repair: derive them from it.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#statelessness-least-work-and-findings

No module-level mutable state and no `node:`, `three`, `@automovie/human` or deep physics or geometry import was found in the call path. It keeps nothing between calls, its results and findings follow the order of its inputs, and what it cannot use is told as a finding or refusal, as its own tests named in the promise section show.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Tests: `packages/kinematics/src/services/AutoMovieKinematicsPathTiming.test.ts` (48 cases). It reads no rig; the cases vary sizes a thousand times, speeds, rests and curve shapes; a way without limit and time has no timing, which is told. Call path and tests are unchanged since d7d2963f66 at 89e1166bbc; its unit (engine) kinematics run passed 1,801 of 1,802, the one failure being an internal test of reportPairs.

- satisfied: true

# src/services/AutoMovieKinematicsPathTiming.ts#AutoMovieKinematicsPathTiming.integrate

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The result is decided by the curve of a way, the pace, marks, rests and limits (declaration or rig) and the tolerance. The call path has 11 declarations in 8 files of kinematics, physics and geometry. A scan of their identifiers for action, body-part and object words found only mechanism and geometry terms (joint kinds, lever arm, queue head, wheel axle, tree walk).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The cubic Hermite approximation and exact quartic remainder bound `|c₃| h⁴ / 64` (`packages/kinematics/src/internal/path-timing/integrateRate.ts`) cite Burden & Faires (2011), Ch. 3.4, Theorem 3.9 via `@reference`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#statelessness-least-work-and-findings

No module-level mutable state and no `node:`, `three`, `@automovie/human` or deep physics or geometry import was found in the call path.

A ramp of more than half the time is silently counted as half (packages/kinematics/src/internal/path-timing/integrateRate.ts, `ease`). Repair: return the clamp as a finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Tests: `packages/kinematics/src/services/AutoMovieKinematicsPathTiming.test.ts` (49 cases). Verifies exact knot values, ramp behavior, and Hermite error bounds across speed, value (`1e-3`, `1`, `1e3`), and time (`0.1`, `1`, `100`) scales; verified passing via `--maxWorkers=1` Vitest.

- satisfied: true
