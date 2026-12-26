# src/services/AutoMovieKinematicsPathLaying.ts#AutoMovieKinematicsPathLaying.lay

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The result is decided by the declared points, rounding and surfaces of a path (declaration and scene). The call path has 493 declarations in 247 files of kinematics, physics and geometry. A scan of their identifiers for action, body-part and object words found only mechanism and geometry terms (joint kinds, lever arm, queue head, wheel axle, tree walk).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

Each path law cites its published method via `@reference` (`fitSpline.ts`, `joinPoints.ts`, `layFreeEnd.ts`, `findCorners.ts` do Carmo 1976, `layRoute.ts` Meek & Walton 1992, `laySurface.ts` do Carmo 1976, `walkLines.ts` Abramowitz & Stegun 1964, `followHeights.ts` de Boor 2001, `turnAlong.ts` Bishop 1975, `fitTurns.ts` Shoemake 1985 and Burden & Faires 2011), and limits (`LEAST_SHARE = 0.02` in `layFreeEnd.ts`, `MOST_KNOTS = 4096` and `ROUNDING = 1e-4` in `fitTurns.ts`) state their origin, unit, and scale.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#statelessness-least-work-and-findings

No module-level mutable state and no `node:`, `three`, `@automovie/human` or deep physics or geometry import was found in the call path.

Code inspection (`packages/kinematics/src/internal/path-laying/layWay.ts:39-250`): derives curve subdivision and corner thresholds from `settleTolerance(props.tolerance)` with no output-frame-rate sampling, prunes no affected points, and reports every invalid tolerance, unused surface, missing ground/surface, corner conflict, or degenerate segment as a finding via `answerWith(..., findings)` while laying the nearest valid curve. Covered by `packages/kinematics/src/services/AutoMovieKinematicsPathLaying.test.ts` (27 cases).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Tests: `packages/kinematics/src/services/AutoMovieKinematicsPathLaying.test.ts` (27 cases), `packages/kinematics/src/services/AutoMovieKinematicsPathPlaying.test.ts` (19 cases). It reads no rig; the cases vary directions, sizes, surfaces, corners and mirrored turns; contradictions are told. Call path and tests are unchanged since d7d2963f66 at 89e1166bbc; its unit (engine) kinematics run passed 1,801 of 1,802, the one failure being an internal test of reportPairs.

- satisfied: true
