# src/services/AutoMovieKinematicsPoseSolve.ts#AutoMovieKinematicsPoseSolve.solve

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The result is decided by the statements and their ranks, the rigs, the near pose and the second. `warmPose` reads chain topology, joint axes, allowed room and site offsets. `stepRanks` identifies a free turn by its phase. Neither calculation reads a motion name or a part name to choose a method.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

`pose-solve/hingeTurn.ts` intersects the circle swept by a rigid site or counterturn pivot with the sphere of requested reach. It compares the two branches within the available joint range. The nearest attainable radius supplies an initial guess when the sphere misses the allowed arc. An open distal joint changes the radius, so `warmPose` estimates the local change in interior angle there.

`pose-solve/stepRanks.ts` takes ranked Gauss-Newton steps. Coupled free turns request Levenberg-Marquardt damping in `ranked-program/serveRank.ts` when the connected component has only angular unknowns. The mean inverse angular cost then has common units. Each component measures its own squared residual after the stronger ranks move. The positive bias is the existing dimensionless pivot softness. The step preserves the stronger rows and leaves the null space of the achieved preference to subsequent ranks. The original pose measurements and tolerances decide acceptance.

`pose-solve/bringBack.ts` corrects the curve of the rows that a step has left with the shortest Gauss-Newton steps back to them, as a second-order correction. `pose-solve/solveSteps.test.ts` turns the last link of an arm and of a crane while the tip keeps its place.

`pose-solve/leaveSaddle.ts` leaves a pose at which a missed wish has no slope left, by directions of negative curvature (Moré and Sorensen 1979). It reads the second derivative of the miss less the pull of the rows that hold, once for each turning unknown and only where a search ended settled at a miss that is not proven. `pose-solve/findFalls.ts` chooses the side toward the middle of the ranges for all unknowns at once. It splits what the ranges do not tell apart by an elimination with complete pivoting (Higham 1990). `pose-solve/leaveSaddle.test.ts` sinks a body on one, two and four stretched limbs, folds a crane with and without bounds back along its own axis, and leaves a limb whose joints end there as the nearest. Limbs that mirror each other keep the body between their ends and give the same pose when they are declared in reverse, both to the tolerance of the staging, and a small bend stays small.

For intermediate joint poses, `listFreedoms` applies the mean value theorem. A neighbour at time distance Δt with value q and speed limit v confines the new value to [q − vΔt, q + vΔt], in the joint's own units. `settleValues` and `readBox` use the intersection at the start and on every step. A joint with a full turn can change representatives, so the test skips it. Empty intersections require new neighbours. A single reachable value can still have nonzero velocity. `pose-solve/readBox.test.ts` covers a mirrored branch and a passage at maximum speed.

`rateOfPose` identifies independent joint rates by zero columns in all active rate equations and inequalities. It excludes finite caller bounds and physical stops. A caller may fit those rates between fixed values while keeping the rates on constrained axes.

`rateOfPose` checks dependent rows with a free direction before accepting the Cholesky solution. When the rates conflict it projects them by weighted least squares in rank order. `pose-solve/rateOfPose.test.ts` checks radial and tangential velocities at three link lengths and directions. `schedule-setting/boundApproaches.test.ts` checks the played arc near an axis-aligned tangent in both directions.

`rateRows` projects an active path's Cartesian velocity as a vector even when one or more position components are outside reach. Dropping only those axes would change the tangent with the choice of frame. The exclusion of missed scalar wishes and the priority of explicit speeds remain in force. `pose-solve/rateRows.test.ts` checks a missed row with almost no freedom left by the stronger rank.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#statelessness-least-work-and-findings

No module-level mutable state and no `node:`, `three`, `@automovie/human` or deep physics or geometry import was found in the call path.

Code inspection (`packages/kinematics/src/internal/pose-solve/solvePose.ts:18-62`): solves only the active part's unknowns at one moment (no output-frame-rate sampling), skips load extraction only when wishes are missed (still computing exact box-bound flags), re-measures every statement on the returned pose, tells in `stopped` whether the search settled, stalled although the slopes still promise a gain, or used up its rounds (a miss counts as the nearest only after the first), and returns all `[...problem.findings, ...state.findings]` via `answerWith`. Covered by `AutoMovieKinematicsPoseSolve.test.ts` (43 cases) and `AutoMovieKinematicsClipFitting.test.ts` (31 cases).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

`pose-solve/warmPose.test.ts` exercises the public solve on fixed and translating roots with reversed axes, offset sites and unequal targets. `ranked-program/solveStructuredRanks.test.ts` checks that the preferred step respects stops and leaves another direction for a weaker rank. The broader promise on unrelated rigs remains unverified until the engine job runs `AutoMovieKinematicsPoseSolve.test.ts` and `AutoMovieKinematicsClipFitting.test.ts` on the changed source.

- satisfied: false
