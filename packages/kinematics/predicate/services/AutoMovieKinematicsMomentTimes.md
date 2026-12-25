# src/services/AutoMovieKinematicsMomentTimes.ts#AutoMovieKinematicsMomentTimes.solve

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The result is decided by the moments, durations, limits and events of the declaration. The call path has 137 declarations in 112 files of kinematics, physics and geometry. A scan of their identifiers for action, body-part and object words found only mechanism and geometry terms (joint kinds, lever arm, queue head, wheel axle, tree walk).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The method and rule: the temporal network of Dechter, Meiri and Pearl with Bellman-Ford, the lexicographic least violation of Khatib et al. (WLO+) and the minimum balance of Young, Tarjan and Orlin, each cited at its code; its constants are stated shares of the tolerance of time. The call path was scanned for literal tolerances and limits; none with a meter margin or without a stated origin decides the result.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#statelessness-least-work-and-findings

No module-level mutable state and no `node:`, `three`, `@automovie/human` or deep physics or geometry import was found in the call path. The function is stateless wiring or a direct rule over its inputs: it keeps nothing between calls, and it drops or clamps no declared part without saying so.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Tests: `packages/kinematics/src/services/AutoMovieKinematicsMomentTimes.test.ts` (52 cases). It reads no geometry; the cases vary cycles, events, contradictions and every time a thousand times longer, and compare random bounds with a plain method. Call path and tests are unchanged since d7d2963f66 at 89e1166bbc; its unit (engine) kinematics run passed 1,801 of 1,802, the one failure being an internal test of reportPairs.

- satisfied: true

# src/services/AutoMovieKinematicsMomentTimes.ts#AutoMovieKinematicsMomentTimes.order

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The result is decided by the moments, durations, limits and events of the declaration. The call path has 9 declarations in 2 files of kinematics, physics and geometry. A scan of their identifiers for action, body-part and object words found only mechanism and geometry terms (joint kinds, lever arm, queue head, wheel axle, tree walk).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The method and rule: joins moments at exact distances into sets with their offsets and sorts each set by offset in the places that it holds in the list. The call path was scanned for literal tolerances and limits; none with a meter margin or without a stated origin decides the result.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#statelessness-least-work-and-findings

No module-level mutable state and no `node:`, `three`, `@automovie/human` or deep physics or geometry import was found in the call path. The function is stateless wiring or a direct rule over its inputs: it keeps nothing between calls, and it drops or clamps no declared part without saying so.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Tests: `packages/kinematics/src/services/AutoMovieKinematicsMomentTimesOrder.test.ts` (1 case). Verifies `order` across stated seconds, chained exact durations, untied groups, simultaneous ties, and multiple time scales (`1e-3`, `1`, `1e3`); verified passing via `--maxWorkers=1` Vitest.

- satisfied: true
