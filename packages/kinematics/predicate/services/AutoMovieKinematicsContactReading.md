# src/services/AutoMovieKinematicsContactReading.ts#AutoMovieKinematicsContactReading.read

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The result is decided by the relations of a phase (declaration), the site surfaces of the rigs and the movement. The call path has 1221 declarations in 714 files of kinematics, physics and geometry.

A scan of their identifiers for action, body-part and object words found only mechanism and geometry terms (joint kinds, lever arm, queue head, wheel axle, tree walk); `isOneLimb` in `packages/kinematics/src/internal/contact-placing/listTaken.ts` was renamed to `isOnOwnChain`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

Places contact outlines, normals, and moving-bearer Hermite curves (`packages/kinematics/src/internal/mass-movement/fitContactWay.ts`, citing Burden & Faires (2011) Ch. 3.4 via `@reference`) by adaptive bisection derived strictly from the motion knots and declared staging tolerances (`tolerance.distance`, `tolerance.angle`, `tolerance.time`), with no output-frame-rate sampling and no undocumented numerical literals.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#statelessness-least-work-and-findings

No module-level mutable state and no `node:`, `three`, `@automovie/human` or deep physics or geometry import was found in the call path.

Code inspection (`packages/kinematics/src/internal/mass-movement/{readMassContacts,preparePhaseContacts,fitContactWay}.ts`): stateless per-phase contact reading with per-call sweep caching, adaptive Hermite subdivision derived from declared tolerances (no `FRAME_STEP`), and explicit findings for missing bearer movement, open directions, non-overlapping sides, or missing friction. Covered by `AutoMovieKinematicsContactReading.test.ts` and `preparePhaseContacts.test.ts` (including time-scale invariance across `0.01 s`, `1 s`, and `10 s`).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Tests: `packages/kinematics/src/internal/mass-movement/preparePhaseContacts.test.ts` (2 cases), `packages/kinematics/src/internal/mass-movement/prepareReserveReader.test.ts` (14 cases), `packages/kinematics/src/services/AutoMovieKinematicsContactReading.test.ts` (25 cases). Since CI commit d7d2963f66, 3 files of the call path, such as `packages/kinematics/src/internal/solve-order/wholeLeaders.ts` changed (compared to 89e1166bbc), and no finished CI run has reported on this source, so the promise is unverified. Repair: run unit (engine) on the head and judge again.

- satisfied: false
