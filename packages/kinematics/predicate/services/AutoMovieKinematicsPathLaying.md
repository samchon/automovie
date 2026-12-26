# src/services/AutoMovieKinematicsPathLaying.ts#AutoMovieKinematicsPathLaying.lay

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The result is decided by the declared points, rounding and surfaces of a path (declaration and scene). The call path has 493 declarations in 247 files of kinematics, physics and geometry. A scan of their identifiers for action, body-part and object words found only mechanism and geometry terms (joint kinds, lever arm, queue head, wheel axle, tree walk).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

Each path law cites its published method via `@reference` (`fitSpline.ts`, `joinPoints.ts`, `layFreeEnd.ts`, `findCorners.ts` do Carmo 1976, `layRoute.ts` Meek & Walton 1992, `laySurface.ts` do Carmo 1976, `walkLines.ts` Abramowitz & Stegun 1964, `followHeights.ts` de Boor 2001, `turnAlong.ts` Bishop 1975, `fitTurns.ts` Shoemake 1985 and Burden & Faires 2011), and limits (`LEAST_SHARE = 0.02` in `layFreeEnd.ts`, `MOST_KNOTS = 4096` and `ROUNDING = 1e-4` in `fitTurns.ts`) state their origin, unit, and scale.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#statelessness-least-work-and-findings

No module-level mutable state and no `node:`, `three`, `@automovie/human` or deep physics or geometry import was found in the call path.

`layWay.ts` derives corner checks from the settled tolerance and returns the nearest curve beside invalid tolerance, surface, ground, corner and degenerate segment findings. `keyTurns.ts` uses the supplied elapsed seconds on a timed point course. Without that clock it reads the resolved point correspondence or indexes the declared moment references once. It reports unmatched, reordered and coincident keys. `layPoints.ts` holds the final place when a timed interval extends past the last point.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

`AutoMovieKinematicsPathLaying.test.ts` checks turns with stated rates, keys between places, missing places and a turn that continues after translation ends. It compares the two passing times and the stationary position and rate before the final rotation. The laying and playing suites vary directions, sizes, surfaces, corners and mirrored turns without reading a rig.

- satisfied: true
