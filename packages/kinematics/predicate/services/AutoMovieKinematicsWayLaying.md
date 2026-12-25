# src/services/AutoMovieKinematicsWayLaying.ts#AutoMovieKinematicsWayLaying.lay

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The result is decided by the paths and courses of the declaration, the rigs that follow them and the scene surfaces. The call path has 1050 declarations in 576 files of kinematics, physics and geometry.

A scan of their identifiers for action, body-part and object words found only mechanism and geometry terms (joint kinds, lever arm, queue head, wheel axle, tree walk); `feet` in `packages/kinematics/src/internal/way-playing/heightsOfWay.ts` was renamed to `places`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

Lays declared paths and routes onto scene surfaces using cubic travel curves and Lie-group attitude interpolation. Every internal solver tolerance and limit in the call path states its origin, unit, and scale (`packages/geometry/src/internal/rotation-vector/leftJacobian.ts`, `quadratic-program/{prepareKktFactor,equilibrateQuadraticCoefficients,quadraticProgram/solveQuadraticInterior}.ts`, and `dense-linear-algebra/prepareIncrementalLdl.ts` in `a89d772a9c`, plus kinematics `pose-solve/` and `ranked-program/` in `904118e9b1` and Wave 5).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#statelessness-least-work-and-findings

No module-level mutable state and no `node:`, `three`, `@automovie/human` or deep physics or geometry import was found in the call path.

Code inspection (`packages/kinematics/src/internal/way-playing/layWays.ts:50-85`): stateless single pass over declared path statements in deterministic order (skipping non-path and rate statements), isolates every failing path statement via `placeFinding` without discarding other paths, and forwards all `layWay`/`limitWay`/`timeWay` findings via `passes.tell`. Covered by `packages/kinematics/src/services/AutoMovieKinematicsWayLaying.test.ts`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Tests: `packages/kinematics/src/services/AutoMovieKinematicsWayLaying.test.ts` (1 case). Verifies `lay` on point and route paths across scales (`0.05`, `1`, `20`) and rotated start orientations, confirming scale-invariant shortest durations; verified passing via `--maxWorkers=1` Vitest.

- satisfied: true
