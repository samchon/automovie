# Core test remediation on PR #5159

This page records the `packages/core` test work on branch `perf/motion-production`. The owner is the core test subagent. The scope is core tests and their helpers in `src/internal/test/`. Product code is out of scope.

## Rules applied

- A facade that forwards to one internal owner gets no suite of its own. Its cases move to the owner's suite.
- A small private helper is tested through the owner that calls it.
- Expectations come from hand arithmetic, closed forms or published references, never from the code under test.
- A shared realization or simulation is computed once only when the code is a pure function of its input and every case only reads it. Samples, cases and tolerances stay unchanged.
- No `@evidence` lines are added or moved. Edited suites drop their residual ones.

## Commits

| Commit | Change |
| --- | --- |
| ecc989ea8c | Moves the room-acoustics cases from `AutoMovieCoreAnalysis.test.ts` to `analyzeRoomAcoustics`, `validateAcousticRequest` and `acousticSettings`, and adds the missing boundaries. |
| 1c26f77f0d | Folds the minorant, periodic cubic, conveyor and scalar Bernstein delegator suites into their owners. |
| c028e649dc | Restores the facade checks the fold dropped: the minorant's `construction` error kind, input immutability on every call, and periodic cubic control immutability and wrapped phases. |
| 0a2f85a297 | Adds the first suite for `measureRenderTextureClosure`. |
| 4170b1dff3 | Realizes each shared split once in `AutoMovieCoreConstructionSplitSeam.test.ts` and `AutoMovieCoreConstructionSplitCompose.test.ts`, and removes their 45 `@evidence` lines. |
| 318c94aa28 | Adds suites for `AutoMovieCoreSubjectDescriber` and for the box, capsule and hull paths of `prepareShapeLocalQuery`, and fixes the closure suite's material colour. |

The earlier commits 928d6daf0e through acf777310c moved topical suites into their solver, boundary and validation owners.

## Census of untested owners

| Owner | Decision | Reason |
| --- | --- | --- |
| `AutoMovieCoreSubjectDescriber` | New suite | Neither it nor `AutoMovieCoreSubjects.describe` and `describeAll` ran in any core suite. |
| `prepareShapeLocalQuery` through `preparePhysicalShapeNearestQuery` and `preparePhysicalShapeDistanceRead` | New suite | The only existing case used a sphere. The box, capsule and hull paths had no test. |
| `measureRenderTextureClosure` | New suite (0a2f85a297) | It is reached only through `AutoMovieCoreRenderMeasure` inventory, which no suite calls. |
| `createProjectileShapeCollider` | Covered | `findFirstProjectileContact.test.ts` drives its static, sampled and certified poses. |
| `AutoMovieCoreMotionAudit` | Covered | `AutoMovieCorePhysicalSimulation.test.ts` calls `run` on episode findings and refusals. |
| `AutoMovieCoreScheduleWalk`, `AutoMovieCoreSchedulePlace` | Covered | `AutoMovieCoreSchedule.test.ts` drives cues, occurrence indices, missing events, callback failures, realized ends and the contact fallback. |
| `AutoMovieCorePhysicalDisturbanceResponse` | Covered | `AutoMovieCorePhysicalBalance.test.ts` drives push branches, sampling and the fall through `prepareDisturbanceSpan`. |
| `AutoMovieCoreXpbdBody` | Covered | 36 suites construct and step it. |
| `AutoMovieCoreMotionKeyCurve` | Covered | It forwards to `prepareMotionKeyCurve`, whose suites call the facade. |
| `prepareDormandPrinceTrajectory` | Covered | The trajectory facade suite checks the published DOPRI5 step, convergence orders and refusals. |

Of 27 single-call delegator suites, 4 were folded into their owners. The other 23 assert behavior that the target suite lacks, so they stay.

## Open items

- Sound cost comes from product code: `mixFilmSound` analyzes twice, the master loop repeats work and Philox allocates per draw. A test-only change cannot remove it without reducing samples.
- `AutoMovieCoreConstruction.test.ts` has no further identical realizations. Its cost is in `realizeConstruction`.
- 38 unreachable sources and duplicated product constants such as `binaryExponent` are product decisions.
- The PMREM atlas bound in `pmremBytes` cites three.js r186. The local `D:/github/contributions/three.js` checkout has no `PMREMGenerator.js`, so the formula was checked against the code's own contract, not upstream.

## Verification gaps

- The two new suites from this round, `AutoMovieCoreSubjectDescriber.test.ts` and `prepareShapeLocalQuery.test.ts`, have not run. The brief allows execution only in the integrated batch.
- The type watch cycle started at 02:44:28 on December 15, 2026 reported no core error after the TS2739 fix and both new suites. Its only errors were in `packages/render/src/internal/scene-assembly/buildSparseMorphLayout.test.ts`, outside this scope.
- No full suite or CI run covers these commits.
