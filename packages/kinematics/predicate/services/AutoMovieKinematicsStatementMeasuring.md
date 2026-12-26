# src/services/AutoMovieKinematicsStatementMeasuring.ts#AutoMovieKinematicsStatementMeasuring.measure

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The result is decided by one resolved statement, its tolerance and a pose or movement of its bodies. The call path has 1137 declarations in 663 files of kinematics, physics and geometry. A scan of their identifiers for action, body-part and object words found only mechanism and geometry terms (joint kinds, lever arm, queue head, wheel axle, tree walk).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The frame residual cites mink, distances and angles (`measureDistance.ts`, `measureAngle.ts`) cite Murray, Li & Sastry (1994), rolling contact slips (`slipOver.ts`) cite Montana (1988), and covered-area / volume derivatives (`measureSeen.ts`) cite Nocedal & Wright (2006) via `@reference`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#statelessness-least-work-and-findings

No module-level mutable state and no `node:`, `three`, `@automovie/human` or deep physics or geometry import was found in the call path.

Code inspection (`packages/kinematics/src/internal/statement-measuring/measureStatement.ts:15-53`): stateless single-pose evaluation with no output-frame-rate sampling, sweeps only links above frames referenced by the statement (`prepareGround`, `sweepScene`), omits only unreadable rows while emitting explicit `ground.findings` and per-ask findings via `answerWith`, and returns deterministic rows and derivatives. Covered by `packages/kinematics/src/services/AutoMovieKinematicsStatementMeasuring.test.ts` (37 cases).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Tests: `packages/kinematics/src/services/AutoMovieKinematicsStatementMeasuring.test.ts` (33 cases). Since CI commit d7d2963f66, 4 files of the call path, such as `packages/kinematics/src/internal/motion-measuring/walkPredicate.ts` changed (compared to 89e1166bbc), and no finished CI run has reported on this source, so the promise is unverified. Repair: run unit (engine) on the head and judge again.

- satisfied: false

# src/services/AutoMovieKinematicsStatementMeasuring.ts#AutoMovieKinematicsStatementMeasuring.follow

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The result is decided by one resolved statement, its tolerance and a pose or movement of its bodies. The call path has 1081 declarations in 609 files of kinematics, physics and geometry. A scan of their identifiers for action, body-part and object words found only mechanism and geometry terms (joint kinds, lever arm, queue head, wheel axle, tree walk).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

`internal/stated-ties/tieCuts.ts` sums each coordinate condition's piecewise cubics. It cuts at their knots, derivative roots and crossings of each finite condition bound. `cubicLevels.ts` brackets a crossing between successive extrema and interpolates the bisected bracket. `followTie.ts` prepares the prior state at each cut and looks up the state strictly before the requested second.

Directional turns and one-way catches still include picture samples. A continuous bound on all such changes remains unverified.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#statelessness-least-work-and-findings

No module-level mutable state and no `node:`, `three`, `@automovie/human` or deep physics or geometry import was found in the call path.

The prepared history is local to the movement. A one-shot request stops before evaluating later poses. The same coordinate cuts partition `tieFaults.ts`. Directional and one-way paths need separate work counts.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

The public short-engagement case in `internal/stated-ties/statedTies.test.ts` combines a 0.1 m hinge about X with a 3 m arm about Z and a second link. It covers a linear engagement and a quadratic release and return within one picture, a fixed root with a standing pose, and a missing start. Existing tests also exercise whole turns and reverse-order queries. Full engine CI remains pending.

- satisfied: false
