# Core test remediation on PR #5159

This page records the `packages/core` test work on branch `perf/motion-production`. The owner is the core test subagent. The scope is core tests and their helpers in `src/internal/test/`. Product code is out of scope.

## Rules applied

- A facade that forwards to one internal owner gets no suite of its own. Its cases move to the owner's suite.
- A small private helper is tested through the owner that calls it.
- Expectations come from hand arithmetic, closed forms or published references, never from the code under test.
- A shared realization or simulation is computed once only when the code is a pure function of its input and every case only reads it. Samples, cases and tolerances stay unchanged.

## Commits

| Commit | Change |
| --- | --- |
| ecc989ea8c | Moves the room-acoustics cases from `AutoMovieCoreAnalysis.test.ts` to `analyzeRoomAcoustics`, `validateAcousticRequest` and `acousticSettings`, and adds the missing boundaries. |
| 1c26f77f0d | Folds the minorant, periodic cubic, conveyor and scalar Bernstein delegator suites into their owners. |
| c028e649dc | Restores the facade checks the fold dropped: the minorant's `construction` error kind, input immutability on every call, and periodic cubic control immutability and wrapped phases. |
| 0a2f85a297 | Adds the first suite for `measureRenderTextureClosure`. |
| 4170b1dff3 | Realizes each shared split once in `AutoMovieCoreConstructionSplitSeam.test.ts` and `AutoMovieCoreConstructionSplitCompose.test.ts`. |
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

## Ray and port fixtures

At `bcfa66d6a6`, local run `10200` failed two of 95 core cases. The ray crossed eight triangles after refitting and the 12-column port repeated directed edge 12 to 13 at the branch rail. The corrected fixtures await the next batch, including the 16-column port and shared-loop refusals that the first failure prevented.

The ray hits both triangles on each diagonal within the inclusive distance range [1, 4]. Reflecting the layers about z = 3 moves two coincident layers beyond the range and brings one layer into it. Checking the original triangle IDs in distance order distinguishes clipping from lost edge hits even if the hit count happens to agree. Three.js `7817146e973c` uses the same inclusive limits in [Mesh.checkIntersection](https://github.com/mrdoob/three.js/blob/7817146e973c0c02deb8f854665f920e9d36a277/src/objects/Mesh.js#L452). AutoMovie also orders equal distances by triangle ID.

The radial fixture uses one branch frame for the port, join and standalone surface. Its station axis v × u points along +X, so the 20 mm rail offset from x = 70 mm takes the branch outside the 80 mm wall. The band and branch must traverse their shared edge in opposite directions, as in the reverse edge lookup in [EdgesGeometry](https://github.com/mrdoob/three.js/blob/7817146e973c0c02deb8f854665f920e9d36a277/src/geometries/EdgesGeometry.js#L114-L116). The shared-loop tests also distinguish invalid input shares from loss of positivity between samples.

## Open items

- Sound cost comes from product code: `mixFilmSound` analyzes twice, the master loop repeats work and Philox allocates per draw. A test-only change cannot remove it without reducing samples.
- `AutoMovieCoreConstruction.test.ts` has no further identical realizations. Its cost is in `realizeConstruction`.
- 38 unreachable sources and duplicated product constants such as `binaryExponent` are product decisions.
- The PMREM atlas bound in `pmremBytes` cites three.js r186. The local `D:/github/contributions/three.js` checkout has no `PMREMGenerator.js`, so the formula was checked against the code's own contract, not upstream.

## Verification gaps

- The two new suites from this round, `AutoMovieCoreSubjectDescriber.test.ts` and `prepareShapeLocalQuery.test.ts`, have not run. The brief allows execution only in the integrated batch.
- The type watch cycle started at 02:44:28 on December 15, 2026 reported no core error after the TS2739 fix and both new suites. Its only errors were in `packages/render/src/internal/scene-assembly/buildSparseMorphLayout.test.ts`, outside this scope.
- No full suite or CI run covers these commits.
