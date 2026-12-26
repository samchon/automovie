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

`layWays.ts` visits declared paths in order, skipping coordinate rates. It reports failed paths through `placeFinding` and keeps the other paths. Before lifting the first point into the starting frame, it associates the resolved moment of each spatial attitude key with the interval boundary or the first point at that moment. An unmatched key retains a null entry for the laying service to report.

When the path is relative to the same body's fixed root frame, `wayTracks` retains the largest distance that a pose answer proves unreachable among the sampled places. It reports that lower bound and its parameter once at the course, including when the witness is a midpoint omitted from the joint fit. The reported gap does not estimate the maximum over the continuous path.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

`AutoMovieKinematicsWayLaying.test.ts` checks shortest durations on rotated point and route paths at scales 0.05, 1 and 20. On a second rig it checks an eased course whose first point and first attitude name the same moment with implicit and explicit zero offsets. Only the added interior key without a matching point produces a missing finding.

- satisfied: true
